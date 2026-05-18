import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const schema = z.object({ action: z.enum(["unlock", "relock"]) });

export async function POST(req: Request, ctx: { params: { id: string } }) {
  const { id } = ctx.params;
  const user = await requireRole(["ADMIN"]).catch(() => null);
  if (!user) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const sheet = await prisma.goalSheet.findUnique({ where: { id } });
  if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  if (parsed.data.action === "unlock") {
    await prisma.goalSheet.update({
      where: { id },
      data: { status: "DRAFT", lockedAt: null },
    });
    await logAudit({ actorId: user.id, action: "SHEET_UNLOCK", entity: "GoalSheet", entityId: id });
  } else {
    await prisma.goalSheet.update({
      where: { id },
      data: { status: "APPROVED", lockedAt: new Date(), approvedAt: new Date(), approvedBy: user.id },
    });
    await logAudit({ actorId: user.id, action: "SHEET_RELOCK", entity: "GoalSheet", entityId: id });
  }

  return NextResponse.json({ ok: true });
}
