import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  sheetId: z.string(),
  goalId: z.string(),
  quarter: z.enum(["Q1", "Q2", "Q3", "Q4"]),
  managerComment: z.string().min(1).max(2000),
});

export async function POST(req: Request) {
  const user = await requireUser().catch(() => null);
  if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (user.role !== "MANAGER" && user.role !== "ADMIN")
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const { sheetId, goalId, quarter, managerComment } = parsed.data;
  const sheet = await prisma.goalSheet.findUnique({ where: { id: sheetId }, include: { user: true } });
  if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (user.role === "MANAGER" && sheet.user.managerId !== user.id)
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  await prisma.checkin.upsert({
    where: { goalId_quarter: { goalId, quarter } },
    update: { managerComment, managerCommentBy: user.id, managerCommentAt: new Date() },
    create: {
      sheetId,
      goalId,
      quarter,
      managerComment,
      managerCommentBy: user.id,
      managerCommentAt: new Date(),
    },
  });

  await logAudit({
    actorId: user.id,
    action: "CHECKIN_MANAGER_COMMENT",
    entity: "Checkin",
    entityId: goalId,
    meta: { quarter, sheetId },
  });

  return NextResponse.json({ ok: true });
}
