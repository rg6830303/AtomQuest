import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

const schema = z.object({ name: z.string().min(1), year: z.number().int().min(2020).max(3000) });

export async function POST(req: Request) {
  const user = await requireRole(["ADMIN"]).catch(() => null);
  if (!user) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const cycle = await prisma.cycle.create({
    data: {
      name: parsed.data.name,
      year: parsed.data.year,
      active: false,
      goalSettingOpen: true,
      startDate: new Date(`${parsed.data.year}-05-01`),
      endDate: new Date(`${parsed.data.year + 1}-04-30`),
    },
  });
  return NextResponse.json({ ok: true, cycle });
}
