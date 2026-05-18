import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { getActiveCycle, quarterIsOpen } from "@/lib/cycle";
import { logAudit } from "@/lib/audit";

const entrySchema = z.object({
  goalId: z.string(),
  quarter: z.enum(["Q1", "Q2", "Q3", "Q4"]),
  actualValue: z.string().nullable().optional(),
  status: z.enum(["NOT_STARTED", "ON_TRACK", "COMPLETED"]),
  employeeComment: z.string().max(2000).optional().default(""),
});

const bodySchema = z.object({ entries: z.array(entrySchema) });

export async function POST(req: Request, ctx: { params: { id: string } }) {
  const { id } = ctx.params;
  const user = await requireUser().catch(() => null);
  if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const sheet = await prisma.goalSheet.findUnique({
    where: { id },
    include: { goals: true },
  });
  if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (sheet.userId !== user.id && user.role !== "ADMIN")
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  if (sheet.status !== "APPROVED" && sheet.status !== "LOCKED")
    return NextResponse.json({ error: "Sheet not approved." }, { status: 400 });

  const cycle = await getActiveCycle();
  if (!cycle || cycle.id !== sheet.cycleId)
    return NextResponse.json({ error: "Cycle not active" }, { status: 400 });

  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const { entries } = parsed.data;
  if (entries.length === 0) return NextResponse.json({ ok: true });

  const quarter = entries[0].quarter;
  if (!quarterIsOpen(cycle, quarter))
    return NextResponse.json({ error: `${quarter} window is closed.` }, { status: 400 });

  const goalById = new Map(sheet.goals.map((g) => [g.id, g] as const));

  await prisma.$transaction(async (tx) => {
    for (const e of entries) {
      const goal = goalById.get(e.goalId);
      if (!goal) continue;
      await tx.checkin.upsert({
        where: { goalId_quarter: { goalId: e.goalId, quarter: e.quarter } },
        update: {
          actualValue: e.actualValue ?? null,
          status: e.status,
          employeeComment: e.employeeComment,
          loggedById: user.id,
        },
        create: {
          sheetId: sheet.id,
          goalId: e.goalId,
          quarter: e.quarter,
          actualValue: e.actualValue ?? null,
          status: e.status,
          employeeComment: e.employeeComment,
          loggedById: user.id,
        },
      });
      // sync goal status + currentAchievement and propagate to shared children
      await tx.goal.update({
        where: { id: e.goalId },
        data: { status: e.status, currentAchievement: e.actualValue ?? null },
      });
      if (goal.sharedParentId === null) {
        await tx.goal.updateMany({
          where: { sharedParentId: goal.id },
          data: { currentAchievement: e.actualValue ?? null, status: e.status },
        });
      }
    }
  });

  await logAudit({
    actorId: user.id,
    action: "CHECKIN_SAVE",
    entity: "GoalSheet",
    entityId: sheet.id,
    meta: { quarter },
  });

  return NextResponse.json({ ok: true });
}
