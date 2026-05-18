import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export async function DELETE(_req: Request, ctx: { params: { id: string } }) {
  const { id } = ctx.params;
  const user = await requireRole(["ADMIN"]).catch(() => null);
  if (!user) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const count = await prisma.goal.count({ where: { thrustAreaId: id } });
  if (count > 0) return NextResponse.json({ error: "Area is in use by existing goals." }, { status: 400 });
  await prisma.thrustArea.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
