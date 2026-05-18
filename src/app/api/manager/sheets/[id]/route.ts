import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const goalEdit = z.object({
  id: z.string(),
  thrustAreaId: z.string(),
  title: z.string().min(1),
  description: z.string().optional().default(""),
  uom: z.enum(["MIN_NUMERIC", "MIN_PERCENT", "MAX_NUMERIC", "MAX_PERCENT", "TIMELINE", "ZERO"]),
  targetValue: z.string().min(1),
  unit: z.string().optional().default(""),
  weightage: z.number().int().min(1).max(100),
});

const schema = z.object({
  action: z.enum(["save", "approve", "return"]),
  goals: z.array(goalEdit),
  returnNote: z.string().optional().default(""),
});

export async function POST(req: Request, ctx: { params: { id: string } }) {
  const { id } = ctx.params;
  const user = await requireUser().catch(() => null);
  if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (user.role !== "MANAGER" && user.role !== "ADMIN")
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const sheet = await prisma.goalSheet.findUnique({
    where: { id },
    include: { user: true, goals: true },
  });
  if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (user.role === "MANAGER" && sheet.user.managerId !== user.id)
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  if (sheet.status !== "SUBMITTED")
    return NextResponse.json({ error: "Sheet is not submitted." }, { status: 400 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const { action, goals, returnNote } = parsed.data;

  const sharedIds = new Set(sheet.goals.filter((g) => g.sharedParentId).map((g) => g.id));

  if (action === "approve") {
    const total = goals.reduce((s, g) => s + g.weightage, 0);
    if (total !== 100)
      return NextResponse.json({ error: "Weightage must total 100%." }, { status: 400 });
    if (goals.some((g) => g.weightage < 10))
      return NextResponse.json({ error: "Min 10% per goal." }, { status: 400 });
    if (goals.length > 8)
      return NextResponse.json({ error: "Max 8 goals." }, { status: 400 });
  }

  await prisma.$transaction(async (tx) => {
    for (const g of goals) {
      if (sharedIds.has(g.id)) {
        // shared children: manager can adjust weightage only
        await tx.goal.update({ where: { id: g.id }, data: { weightage: g.weightage } });
      } else {
        await tx.goal.update({
          where: { id: g.id },
          data: {
            thrustAreaId: g.thrustAreaId,
            title: g.title,
            description: g.description,
            uom: g.uom,
            targetValue: g.targetValue,
            unit: g.unit,
            weightage: g.weightage,
          },
        });
      }
    }

    if (action === "approve") {
      await tx.goalSheet.update({
        where: { id: sheet.id },
        data: {
          status: "APPROVED",
          approvedAt: new Date(),
          approvedBy: user.id,
          lockedAt: new Date(),
          returnNote: null,
        },
      });
    } else if (action === "return") {
      await tx.goalSheet.update({
        where: { id: sheet.id },
        data: { status: "RETURNED", returnNote },
      });
    }
  });

  await logAudit({
    actorId: user.id,
    action:
      action === "approve" ? "SHEET_APPROVE" : action === "return" ? "SHEET_RETURN" : "SHEET_MANAGER_EDIT",
    entity: "GoalSheet",
    entityId: sheet.id,
    meta: { returnNote: action === "return" ? returnNote : undefined },
  });

  return NextResponse.json({ ok: true });
}
