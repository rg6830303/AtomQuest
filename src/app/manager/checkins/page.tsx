import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getActiveCycle, QUARTERS } from "@/lib/cycle";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { ProgressBar } from "@/components/ProgressBar";
import { weightedSheetScore } from "@/lib/scoring";
import { formatPct } from "@/lib/utils";

export default async function ManagerCheckinsPage() {
  const user = await requireUser();
  const cycle = await getActiveCycle();
  if (!cycle) return null;

  const sheets = await prisma.goalSheet.findMany({
    where: {
      cycleId: cycle.id,
      status: { in: ["APPROVED", "LOCKED"] },
      ...(user.role === "MANAGER" ? { user: { managerId: user.id } } : {}),
    },
    include: { user: true, goals: true, checkins: true },
    orderBy: { user: { name: "asc" } },
  });

  return (
    <div>
      <PageHeader
        title="Team Check-ins"
        subtitle={`${cycle.name} · planned vs. actual across your team`}
      />

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="table-th">Employee</th>
              <th className="table-th">Goals</th>
              <th className="table-th">Overall</th>
              {QUARTERS.map((q) => (
                <th key={q} className="table-th">
                  {q}
                </th>
              ))}
              <th className="table-th"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {sheets.map((s) => {
              const score = weightedSheetScore(s.goals);
              const total = s.goals.length;
              const done = (q: string) => s.checkins.filter((c) => c.quarter === q && c.actualValue).length;
              const mgr = (q: string) => s.checkins.filter((c) => c.quarter === q && c.managerComment).length;
              return (
                <tr key={s.id}>
                  <td className="table-td">
                    <div className="font-medium">{s.user.name}</div>
                    <div className="text-xs text-slate-500">{s.user.designation}</div>
                  </td>
                  <td className="table-td">{total}</td>
                  <td className="table-td w-48">
                    <ProgressBar value={score} />
                    <div className="mt-1 text-xs text-slate-500">{formatPct(score)}</div>
                  </td>
                  {QUARTERS.map((q) => {
                    const d = done(q);
                    return (
                      <td key={q} className="table-td">
                        <div className="flex flex-col gap-1">
                          <span className={d > 0 ? "pill-green" : "pill-gray"}>
                            EE {d}/{total}
                          </span>
                          <span className={mgr(q) > 0 ? "pill-blue" : "pill-gray"}>
                            MGR {mgr(q)}/{total}
                          </span>
                        </div>
                      </td>
                    );
                  })}
                  <td className="table-td text-right">
                    <Link href={`/manager/sheets/${s.id}`} className="text-sm font-semibold text-navy-700 hover:underline">
                      Open →
                    </Link>
                  </td>
                </tr>
              );
            })}
            {sheets.length === 0 ? (
              <tr>
                <td className="table-td" colSpan={4 + QUARTERS.length}>
                  <div className="py-6 text-center text-sm text-slate-500">No approved sheets yet.</div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
