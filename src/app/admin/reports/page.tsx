import { prisma } from "@/lib/prisma";
import { getActiveCycle, QUARTERS } from "@/lib/cycle";
import { requireRole } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { UOM_LABELS, computeProgress } from "@/lib/scoring";
import { formatPct } from "@/lib/utils";

export default async function ReportsPage() {
  await requireRole(["ADMIN"]);
  const cycle = await getActiveCycle();
  if (!cycle) return <div>No active cycle.</div>;

  const sheets = await prisma.goalSheet.findMany({
    where: { cycleId: cycle.id },
    include: {
      user: { select: { name: true, email: true, department: true, designation: true, manager: { select: { name: true } } } },
      goals: { include: { thrustArea: true, checkins: true } },
    },
  });

  return (
    <div>
      <PageHeader
        title="Achievement Report"
        subtitle={`${cycle.name} · planned vs. actual across all employees`}
        actions={
          <div className="flex gap-2">
            <a href={`/api/admin/reports/achievement?cycleId=${cycle.id}&format=csv`} className="btn-primary">
              Download CSV
            </a>
            <a
              href={`/api/admin/reports/achievement?cycleId=${cycle.id}&format=excel`}
              className="btn-ghost"
            >
              Download Excel
            </a>
          </div>
        }
      />

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="table-th">Employee</th>
              <th className="table-th">Manager</th>
              <th className="table-th">Department</th>
              <th className="table-th">Goal</th>
              <th className="table-th">Thrust</th>
              <th className="table-th">UoM</th>
              <th className="table-th">Target</th>
              <th className="table-th">Weight</th>
              <th className="table-th">Actual</th>
              <th className="table-th">Progress</th>
              {QUARTERS.map((q) => <th key={q} className="table-th">{q}</th>)}
              <th className="table-th">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {sheets.flatMap((s) =>
              s.goals.map((g) => {
                const p = computeProgress(g.uom, g.targetValue, g.currentAchievement);
                const q = (qq: string) =>
                  g.checkins.find((c) => c.quarter === qq)?.actualValue ?? "—";
                return (
                  <tr key={g.id}>
                    <td className="table-td">{s.user.name}</td>
                    <td className="table-td text-xs">{s.user.manager?.name ?? "—"}</td>
                    <td className="table-td text-xs">{s.user.department}</td>
                    <td className="table-td">{g.title}</td>
                    <td className="table-td text-xs">{g.thrustArea.name}</td>
                    <td className="table-td text-xs">{UOM_LABELS[g.uom]}</td>
                    <td className="table-td">{g.targetValue} {g.unit}</td>
                    <td className="table-td">{g.weightage}%</td>
                    <td className="table-td">{g.currentAchievement ?? "—"}</td>
                    <td className="table-td">{formatPct(p)}</td>
                    {QUARTERS.map((qq) => (
                      <td key={qq} className="table-td text-xs">{q(qq)}</td>
                    ))}
                    <td className="table-td text-xs">{g.status.replace("_", " ")}</td>
                  </tr>
                );
              }),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
