import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

const schema = z.object({ name: z.string().min(1).max(80) });

export async function POST(req: Request) {
  const user = await requireRole(["ADMIN"]).catch(() => null);
  if (!user) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  try {
    const t = await prisma.thrustArea.create({ data: { name: parsed.data.name.trim() } });
    return NextResponse.json({ ok: true, id: t.id });
  } catch {
    return NextResponse.json({ error: "Already exists" }, { status: 400 });
  }
}
