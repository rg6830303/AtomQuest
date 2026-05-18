import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getActiveCycle, QUARTERS } from "@/lib/cycle";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { ProgressBar } from "@/components/ProgressBar";
import { weightedSheetScore } from "@/lib/scoring";
import { formatPct } from "@/lib/utils";

export default async function AdminOverview() {
  await requireUser();
  const cycle = await getActiveCycle();
  if (!cycle) {
    return (
      <div>
        <PageHeader title="No active cycle" subtitle="Create or activate a cycle to begin." />
        <Link href="/admin/cycles" className="btn-primary">
          Manage cycles →
        </Link>
      </div>
    );
  }

  const [users, sheets, checkins] = await Promise.all([
    prisma.user.findMany({ include: { goalSheets: { where: { cycleId: cycle.id } } } }),
    prisma.goalSheet.findMany({
      where: { cycleId: cycle.id },
      include: { user: true, goals: true, checkins: true },
    }),
    prisma.checkin.findMany({ where: { sheet: { cycleId: cycle.id } } }),
  ]);

  const employees = users.filter((u) => u.role === "EMPLOYEE");
  const submitted = sheets.filter((s) => s.status === "SUBMITTED").length;
  const approved = sheets.filter((s) => s.status === "APPROVED" || s.status === "LOCKED").length;
  const draft = sheets.filter((s) => s.status === "DRAFT").length;
  const returned = sheets.filter((s) => s.status === "RETURNED").length;
  const overall = sheets.length
    ? sheets.reduce((s, sh) => s + weightedSheetScore(sh.goals), 0) / sheets.length
    : 0;

  return (
    <div>
      <PageHeader
        title="Cycle Overview"
        subtitle={`${cycle.name} · ${employees.length} employees`}
        actions={
          <Link href="/admin/cycles" className="btn-ghost">
            Cycle settings
          </Link>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Employees" value={employees.length} />
        <StatCard label="Approved sheets" value={approved} tone="good" />
        <StatCard label="Pending approval" value={submitted} tone={submitted ? "warn" : "default"} />
        <StatCard label="Drafts / returned" value={draft + returned} />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <StatCard label="Org overall progress" value={formatPct(overall)} tone="brand" />
        {QUARTERS.map((q) => {
          const done = checkins.filter((c) => c.quarter === q && c.actualValue).length;
          const need = sheets.reduce((a, s) => a + s.goals.length, 0);
          return (
            <StatCard
              key={q}
              label={`${q} check-ins logged`}
              value={`${done}/${need}`}
              hint={cycle[`${q.toLowerCase()}Open` as "q1Open"] ? "Window open" : "Window closed"}
            />
          );
        })}
      </div>

      <div className="mt-6 card">
        <div className="border-b border-slate-200 p-4 flex items-center justify-between">
          <div className="text-base font-bold text-navy-900">Completion dashboard</div>
          <div className="flex gap-2 text-xs">
            <Link href="/admin/reports" className="btn-ghost">Export reports</Link>
            <Link href="/admin/audit" className="btn-ghost">Audit log</Link>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-th">Employee</th>
                <th className="table-th">Manager</th>
                <th className="table-th">Status</th>
                <th className="table-th">Progress</th>
                {QUARTERS.map((q) => <th key={q} className="table-th">{q}</th>)}
                <th className="table-th"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {sheets.map((s) => {
                const score = weightedSheetScore(s.goals);
                const counts = (q: string) => ({
                  total: s.goals.length,
                  ee: s.checkins.filter((c) => c.quarter === q && c.actualValue).length,
                  mgr: s.checkins.filter((c) => c.quarter === q && c.managerComment).length,
                });
                return (
                  <tr key={s.id}>
                    <td className="table-td font-medium">{s.user.name}</td>
                    <td className="table-td text-xs text-slate-500">
                      {s.user.managerId ? users.find((u) => u.id === s.user.managerId)?.name ?? "—" : "—"}
                    </td>
                    <td className="table-td">{s.status}</td>
                    <td className="table-td w-40">
                      <ProgressBar value={score} />
                      <div className="mt-1 text-xs text-slate-500">{formatPct(score)}</div>
                    </td>
                    {QUARTERS.map((q) => {
                      const c = counts(q);
                      return (
                        <td key={q} className="table-td text-xs">
                          <div className="flex flex-col gap-1">
                            <span className={c.ee > 0 ? "pill-green" : "pill-gray"}>EE {c.ee}/{c.total}</span>
                            <span className={c.mgr > 0 ? "pill-blue" : "pill-gray"}>MGR {c.mgr}/{c.total}</span>
                          </div>
                        </td>
                      );
                    })}
                    <td className="table-td">
                      <Link href={`/admin/sheets/${s.id}`} className="text-sm font-semibold text-navy-700 hover:underline">
                        Inspect →
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {sheets.length === 0 ? (
                <tr><td className="table-td" colSpan={5 + QUARTERS.length}>
                  <div className="py-6 text-center text-sm text-slate-500">No sheets yet for this cycle.</div>
                </td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
