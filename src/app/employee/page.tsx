import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getActiveCycle } from "@/lib/cycle";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { SheetStatusPill, GoalStatusPill } from "@/components/StatusPill";
import { ProgressBar } from "@/components/ProgressBar";
import { weightedSheetScore, computeProgress } from "@/lib/scoring";
import { formatPct } from "@/lib/utils";

export default async function EmployeeDashboard() {
  const user = await requireUser();
  const cycle = await getActiveCycle();

  if (!cycle) {
    return (
      <div className="card p-6">
        <PageHeader title="No active cycle" subtitle="An admin needs to open a cycle." />
      </div>
    );
  }

  const sheet = await prisma.goalSheet.findUnique({
    where: { userId_cycleId: { userId: user.id, cycleId: cycle.id } },
    include: { goals: { include: { thrustArea: true } } },
  });

  const totalWeight = sheet?.goals.reduce((s, g) => s + g.weightage, 0) ?? 0;
  const score = sheet ? weightedSheetScore(sheet.goals) : 0;
  const completed = sheet?.goals.filter((g) => g.status === "COMPLETED").length ?? 0;
  const onTrack = sheet?.goals.filter((g) => g.status === "ON_TRACK").length ?? 0;

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        subtitle={`${cycle.name} · ${user.department ?? ""}`}
        actions={
          <Link href="/employee/goals" className="btn-primary">
            {sheet ? "Open my goal sheet" : "Create my goal sheet"}
          </Link>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard
          label="Sheet status"
          value={sheet ? sheet.status.replace("_", " ") : "Not Started"}
          hint={sheet?.submittedAt ? `Submitted ${sheet.submittedAt.toLocaleDateString()}` : "Awaiting submission"}
        />
        <StatCard label="Goals" value={sheet?.goals.length ?? 0} hint="Max 8 per cycle" />
        <StatCard
          label="Total Weightage"
          value={`${totalWeight}%`}
          tone={totalWeight === 100 ? "good" : "warn"}
          hint="Must equal 100% to submit"
        />
        <StatCard
          label="Overall Progress"
          value={formatPct(score)}
          tone={score >= 0.85 ? "good" : score >= 0.5 ? "brand" : "warn"}
          hint={`${completed} completed · ${onTrack} on track`}
        />
      </div>

      <div className="mt-6 card p-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-base font-bold text-navy-900">Your goal sheet</div>
            <div className="text-xs text-slate-500">
              {sheet ? <SheetStatusPill status={sheet.status} /> : "No sheet yet."}
            </div>
          </div>
          {sheet?.returnNote ? (
            <div className="max-w-md rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <span className="font-semibold">Returned for rework:</span> {sheet.returnNote}
            </div>
          ) : null}
        </div>

        {sheet && sheet.goals.length > 0 ? (
          <div className="mt-4 overflow-hidden rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="table-th">Goal</th>
                  <th className="table-th">Thrust Area</th>
                  <th className="table-th">Weight</th>
                  <th className="table-th">Target</th>
                  <th className="table-th">Actual</th>
                  <th className="table-th">Progress</th>
                  <th className="table-th">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {sheet.goals.map((g) => {
                  const p = computeProgress(g.uom, g.targetValue, g.currentAchievement);
                  return (
                    <tr key={g.id}>
                      <td className="table-td font-medium">{g.title}</td>
                      <td className="table-td">{g.thrustArea.name}</td>
                      <td className="table-td">{g.weightage}%</td>
                      <td className="table-td">
                        {g.targetValue} {g.unit ?? ""}
                      </td>
                      <td className="table-td">{g.currentAchievement ?? "—"}</td>
                      <td className="table-td w-40">
                        <ProgressBar value={p} />
                        <div className="mt-1 text-xs text-slate-500">{formatPct(p)}</div>
                      </td>
                      <td className="table-td"><GoalStatusPill status={g.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
            <div className="text-sm text-slate-600">
              You haven't created any goals for this cycle yet.
            </div>
            <Link href="/employee/goals" className="btn-primary mt-3 inline-flex">
              Start your goal sheet →
            </Link>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <div className="text-base font-bold text-navy-900">Quarterly check-ins</div>
          <p className="mt-1 text-sm text-slate-600">
            Log planned vs. actual achievement each quarter. Active windows are highlighted by your admin.
          </p>
          <Link href="/employee/checkins" className="btn-ghost mt-3 inline-flex">
            Go to check-ins
          </Link>
        </div>
        <div className="card p-5">
          <div className="text-base font-bold text-navy-900">How goal scoring works</div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
            <li>Min (higher is better): Achievement ÷ Target</li>
            <li>Max (lower is better): Target ÷ Achievement</li>
            <li>Timeline: 100% if delivered on/before deadline</li>
            <li>Zero: 100% if Actual = 0, else 0%</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
