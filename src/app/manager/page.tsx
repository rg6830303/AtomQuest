import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getActiveCycle, QUARTERS } from "@/lib/cycle";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { SheetStatusPill } from "@/components/StatusPill";
import { ProgressBar } from "@/components/ProgressBar";
import { weightedSheetScore } from "@/lib/scoring";
import { formatPct } from "@/lib/utils";

export default async function ManagerDashboard() {
  const user = await requireUser();
  const cycle = await getActiveCycle();
  if (!cycle) {
    return (
      <div className="card p-6">
        <PageHeader title="No active cycle" subtitle="An admin needs to open a cycle." />
      </div>
    );
  }

  const reports = await prisma.user.findMany({
    where: user.role === "ADMIN" ? {} : { managerId: user.id },
    include: {
      goalSheets: {
        where: { cycleId: cycle.id },
        include: { goals: true, checkins: true },
      },
    },
    orderBy: { name: "asc" },
  });

  const submitted = reports.filter((r) => r.goalSheets[0]?.status === "SUBMITTED").length;
  const approved = reports.filter(
    (r) => r.goalSheets[0]?.status === "APPROVED" || r.goalSheets[0]?.status === "LOCKED",
  ).length;
  const noSheet = reports.filter((r) => !r.goalSheets[0] || r.goalSheets[0].status === "DRAFT" || r.goalSheets[0].status === "RETURNED").length;

  return (
    <div>
      <PageHeader
        title="Team Dashboard"
        subtitle={`${cycle.name} · ${reports.length} direct reports`}
        actions={
          <Link href="/manager/approvals" className="btn-primary">
            Review approvals →
          </Link>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Team size" value={reports.length} />
        <StatCard label="Awaiting approval" value={submitted} tone={submitted ? "warn" : "default"} />
        <StatCard label="Approved" value={approved} tone="good" />
        <StatCard label="Draft / returned" value={noSheet} hint="Not yet submitted" />
      </div>

      <div className="mt-6 card">
        <div className="border-b border-slate-200 p-4">
          <div className="text-base font-bold text-navy-900">Team goal sheets</div>
          <div className="text-xs text-slate-500">Progress reflects current achievement vs. target.</div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-th">Employee</th>
                <th className="table-th">Status</th>
                <th className="table-th">Goals</th>
                <th className="table-th">Total Weight</th>
                <th className="table-th">Overall progress</th>
                {QUARTERS.map((q) => (
                  <th key={q} className="table-th">
                    {q}
                  </th>
                ))}
                <th className="table-th"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {reports.map((r) => {
                const s = r.goalSheets[0];
                const goals = s?.goals ?? [];
                const total = goals.reduce((a, g) => a + g.weightage, 0);
                const score = weightedSheetScore(goals);
                const qDone = (q: string) => (s?.checkins ?? []).filter((c) => c.quarter === q).length;
                return (
                  <tr key={r.id}>
                    <td className="table-td">
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-slate-500">{r.designation ?? r.email}</div>
                    </td>
                    <td className="table-td">{s ? <SheetStatusPill status={s.status} /> : <span className="pill-gray">No sheet</span>}</td>
                    <td className="table-td">{goals.length}</td>
                    <td className="table-td">
                      <span className={total === 100 ? "text-emerald-700" : "text-amber-700"}>{total}%</span>
                    </td>
                    <td className="table-td w-48">
                      <ProgressBar value={score} />
                      <div className="mt-1 text-xs text-slate-500">{formatPct(score)}</div>
                    </td>
                    {QUARTERS.map((q) => (
                      <td key={q} className="table-td">
                        {qDone(q) > 0 ? (
                          <span className="pill-green">{qDone(q)}/{goals.length}</span>
                        ) : (
                          <span className="pill-gray">0/{goals.length || 0}</span>
                        )}
                      </td>
                    ))}
                    <td className="table-td text-right">
                      {s ? (
                        <Link href={`/manager/sheets/${s.id}`} className="text-sm font-semibold text-navy-700 hover:underline">
                          Open →
                        </Link>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
              {reports.length === 0 ? (
                <tr>
                  <td className="table-td" colSpan={5 + QUARTERS.length + 1}>
                    <div className="py-6 text-center text-sm text-slate-500">
                      No direct reports linked. Admin can assign reportees via the Users page.
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
