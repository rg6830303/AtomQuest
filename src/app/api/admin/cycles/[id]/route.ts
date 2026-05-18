import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

const schema = z.object({
  active: z.boolean(),
  goalSettingOpen: z.boolean(),
  q1Open: z.boolean(),
  q2Open: z.boolean(),
  q3Open: z.boolean(),
  q4Open: z.boolean(),
});

export async function PUT(req: Request, ctx: { params: { id: string } }) {
  const { id } = ctx.params;
  const user = await requireRole(["ADMIN"]).catch(() => null);
  if (!user) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  // If marking active, deactivate others
  if (parsed.data.active) {
    await prisma.cycle.updateMany({
      where: { id: { not: id }, active: true },
      data: { active: false },
    });
  }

  const cycle = await prisma.cycle.update({ where: { id }, data: parsed.data });
  return NextResponse.json({ ok: true, cycle });
}
