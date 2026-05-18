import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { SheetStatusPill, GoalStatusPill } from "@/components/StatusPill";
import { UOM_LABELS, computeProgress } from "@/lib/scoring";
import { formatPct } from "@/lib/utils";
import { AdminUnlockButtons } from "./AdminUnlockButtons";

export default async function AdminSheet({ params }: { params: { id: string } }) {
  const { id } = params;
  await requireUser();
  const sheet = await prisma.goalSheet.findUnique({
    where: { id },
    include: {
      user: true,
      cycle: true,
      goals: { include: { thrustArea: true } },
      checkins: true,
    },
  });
  if (!sheet) notFound();

  return (
    <div>
      <PageHeader
        title={`${sheet.user.name} — Sheet`}
        subtitle={`${sheet.cycle.name}`}
        actions={
          <div className="flex items-center gap-2">
            <SheetStatusPill status={sheet.status} />
            <Link href="/admin" className="btn-ghost">← Back</Link>
          </div>
        }
      />

      <AdminUnlockButtons sheetId={sheet.id} status={sheet.status} />

      <div className="mt-4 card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="table-th">Goal</th>
              <th className="table-th">Thrust Area</th>
              <th className="table-th">UoM</th>
              <th className="table-th">Target</th>
              <th className="table-th">Weight</th>
              <th className="table-th">Achievement</th>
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
                  <td className="table-td">{UOM_LABELS[g.uom]}</td>
                  <td className="table-td">{g.targetValue} {g.unit}</td>
                  <td className="table-td">{g.weightage}%</td>
                  <td className="table-td">{g.currentAchievement ?? "—"}</td>
                  <td className="table-td">{formatPct(p)}</td>
                  <td className="table-td"><GoalStatusPill status={g.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
