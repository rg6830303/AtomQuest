import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { UOM_LABELS, computeProgress } from "@/lib/scoring";

function csvEscape(v: string | number | null | undefined) {
  if (v === null || v === undefined) return "";
  const s = String(v);
  if (s.includes(",") || s.includes("\"") || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(req: Request) {
  const user = await requireRole(["ADMIN"]).catch(() => null);
  if (!user) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const url = new URL(req.url);
  const cycleId = url.searchParams.get("cycleId");
  const format = url.searchParams.get("format") ?? "csv";
  if (!cycleId) return NextResponse.json({ error: "cycleId required" }, { status: 400 });

  const sheets = await prisma.goalSheet.findMany({
    where: { cycleId },
    include: {
      user: { include: { manager: { select: { name: true } } } },
      goals: { include: { thrustArea: true, checkins: true } },
      cycle: true,
    },
  });

  const headers = [
    "Cycle",
    "Employee",
    "Email",
    "Department",
    "Designation",
    "Manager",
    "Sheet Status",
    "Goal",
    "Thrust Area",
    "UoM",
    "Target",
    "Unit",
    "Weightage (%)",
    "Current Achievement",
    "Q1 Actual",
    "Q2 Actual",
    "Q3 Actual",
    "Q4 Actual",
    "Progress (%)",
    "Status",
  ];

  const rows: (string | number | null)[][] = [];
  for (const s of sheets) {
    for (const g of s.goals) {
      const q = (qq: string) => g.checkins.find((c) => c.quarter === qq)?.actualValue ?? "";
      const p = computeProgress(g.uom, g.targetValue, g.currentAchievement);
      rows.push([
        s.cycle.name,
        s.user.name,
        s.user.email,
        s.user.department ?? "",
        s.user.designation ?? "",
        s.user.manager?.name ?? "",
        s.status,
        g.title,
        g.thrustArea.name,
        UOM_LABELS[g.uom],
        g.targetValue,
        g.unit ?? "",
        g.weightage,
        g.currentAchievement ?? "",
        q("Q1"),
        q("Q2"),
        q("Q3"),
        q("Q4"),
        (p * 100).toFixed(1),
        g.status,
      ]);
    }
  }

  const csv =
    [headers, ...rows]
      .map((r) => r.map(csvEscape).join(","))
      .join("\n") + "\n";

  const isExcel = format === "excel";
  const filename = `achievement_${sheets[0]?.cycle.name?.replace(/\s+/g, "_") ?? "report"}.${isExcel ? "xls" : "csv"}`;

  // Excel can open a CSV with .xls extension and a TSV-compatible mime, but the
  // simplest cost-conscious approach is plain CSV with the right filename.
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": isExcel ? "application/vnd.ms-excel" : "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
