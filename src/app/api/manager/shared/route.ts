import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  cycleId: z.string(),
  title: z.string().min(1),
  description: z.string().optional().default(""),
  thrustAreaId: z.string(),
  uom: z.enum(["MIN_NUMERIC", "MIN_PERCENT", "MAX_NUMERIC", "MAX_PERCENT", "TIMELINE", "ZERO"]),
  targetValue: z.string().min(1),
  unit: z.string().optional().default(""),
  weightage: z.number().int().min(10).max(100),
  primaryOwnerId: z.string(),
  recipientIds: z.array(z.string()).min(1),
});

export async function POST(req: Request) {
  const user = await requireUser().catch(() => null);
  if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (user.role !== "MANAGER" && user.role !== "ADMIN")
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });

  const p = parsed.data;

  // ensure primary owner has a sheet; create if not
  const primarySheet = await prisma.goalSheet.upsert({
    where: { userId_cycleId: { userId: p.primaryOwnerId, cycleId: p.cycleId } },
    update: {},
    create: { userId: p.primaryOwnerId, cycleId: p.cycleId, status: "DRAFT" },
  });
  if (primarySheet.status === "APPROVED" || primarySheet.status === "LOCKED") {
    return NextResponse.json(
      { error: "Primary owner's sheet is already locked. Unlock via Admin to push new shared goals." },
      { status: 400 },
    );
  }

  // Create parent goal on the primary owner's sheet
  const parentGoal = await prisma.goal.create({
    data: {
      sheetId: primarySheet.id,
      thrustAreaId: p.thrustAreaId,
      title: p.title,
      description: p.description,
      uom: p.uom,
      targetValue: p.targetValue,
      unit: p.unit,
      weightage: p.weightage,
    },
  });

  // For each recipient, ensure sheet & create a shared child goal
  for (const rid of p.recipientIds) {
    if (rid === p.primaryOwnerId) continue;
    const sheet = await prisma.goalSheet.upsert({
      where: { userId_cycleId: { userId: rid, cycleId: p.cycleId } },
      update: {},
      create: { userId: rid, cycleId: p.cycleId, status: "DRAFT" },
    });
    if (sheet.status === "APPROVED" || sheet.status === "LOCKED") continue;
    await prisma.goal.create({
      data: {
        sheetId: sheet.id,
        thrustAreaId: p.thrustAreaId,
        title: p.title,
        description: p.description,
        uom: p.uom,
        targetValue: p.targetValue,
        unit: p.unit,
        weightage: p.weightage,
        sharedParentId: parentGoal.id,
      },
    });
  }

  await logAudit({
    actorId: user.id,
    action: "SHARED_GOAL_CREATE",
    entity: "Goal",
    entityId: parentGoal.id,
    meta: { recipients: p.recipientIds, primaryOwnerId: p.primaryOwnerId },
  });

  return NextResponse.json({ ok: true, parentId: parentGoal.id });
}
