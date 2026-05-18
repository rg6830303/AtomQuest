import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

const schema = z.object({
  name: z.string().min(1),
  role: z.enum(["EMPLOYEE", "MANAGER", "ADMIN"]),
  department: z.string().nullable().optional(),
  designation: z.string().nullable().optional(),
  managerId: z.string().nullable().optional(),
});

export async function PUT(req: Request, ctx: { params: { id: string } }) {
  const { id } = ctx.params;
  const user = await requireRole(["ADMIN"]).catch(() => null);
  if (!user) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  await prisma.user.update({
    where: { id },
    data: {
      name: parsed.data.name,
      role: parsed.data.role,
      department: parsed.data.department || null,
      designation: parsed.data.designation || null,
      managerId: parsed.data.managerId || null,
    },
  });
  return NextResponse.json({ ok: true });
}
