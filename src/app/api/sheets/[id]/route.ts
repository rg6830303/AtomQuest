import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const goalSchema = z.object({
  id: z.string().optional(),
  thrustAreaId: z.string().min(1),
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional().default(""),
  uom: z.enum(["MIN_NUMERIC", "MIN_PERCENT", "MAX_NUMERIC", "MAX_PERCENT", "TIMELINE", "ZERO"]),
  targetValue: z.string().min(1),
  unit: z.string().max(40).optional().default(""),
  weightage: z.number().int().min(1).max(100),
  sharedParentId: z.string().nullable().optional(),
});

const bodySchema = z.object({
  goals: z.array(goalSchema),
  submit: z.boolean().optional().default(false),
});

export async function PUT(req: Request, ctx: { params: { id: string } }) {
  const { id } = ctx.params;
  const user = await requireUser().catch(() => null);
  if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const sheet = await prisma.goalSheet.findUnique({
    where: { id },
    include: { cycle: true, goals: true },
  });
  if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (sheet.userId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  if (sheet.status === "APPROVED" || sheet.status === "LOCKED") {
    return NextResponse.json({ error: "Sheet is locked." }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  const { goals, submit } = parsed.data;

  if (goals.length > 8) return NextResponse.json({ error: "Max 8 goals allowed." }, { status: 400 });
  if (submit) {
    if (goals.length === 0) return NextResponse.json({ error: "Add at least one goal." }, { status: 400 });
    const total = goals.reduce((s, g) => s + g.weightage, 0);
    if (total !== 100)
      return NextResponse.json({ error: "Total weightage must equal 100%." }, { status: 400 });
    if (goals.some((g) => g.weightage < 10))
      return NextResponse.json({ error: "Each goal must have at least 10% weightage." }, { status: 400 });
  }

  const existingIds = new Set(sheet.goals.map((g) => g.id));
  const incomingIds = new Set(goals.filter((g) => g.id).map((g) => g.id!));
  const toDelete = [...existingIds].filter((gid) => !incomingIds.has(gid));

  // protect shared children — cannot edit title/target/uom from employee side
  const sharedById = new Map(
    sheet.goals.filter((g) => g.sharedParentId).map((g) => [g.id, g] as const),
  );

  await prisma.$transaction(async (tx) => {
    if (toDelete.length) {
      // only allow delete on non-shared rows
      const safeToDelete = sheet.goals
        .filter((g) => toDelete.includes(g.id) && !g.sharedParentId)
        .map((g) => g.id);
      if (safeToDelete.length) await tx.goal.deleteMany({ where: { id: { in: safeToDelete } } });
    }

    for (const g of goals) {
      if (g.id && existingIds.has(g.id)) {
        const shared = sharedById.get(g.id);
        if (shared) {
          // employee can only adjust weightage on shared goals
          await tx.goal.update({
            where: { id: g.id },
            data: { weightage: g.weightage },
          });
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
      } else {
        await tx.goal.create({
          data: {
            sheetId: sheet.id,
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

    if (submit) {
      await tx.goalSheet.update({
        where: { id: sheet.id },
        data: { status: "SUBMITTED", submittedAt: new Date(), returnNote: null },
      });
    }
  });

  if (submit) {
    await logAudit({
      actorId: user.id,
      action: "SHEET_SUBMIT",
      entity: "GoalSheet",
      entityId: sheet.id,
    });
  }

  return NextResponse.json({ ok: true });
}
