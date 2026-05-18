import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getActiveCycle } from "@/lib/cycle";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { SheetStatusPill } from "@/components/StatusPill";

export default async function ApprovalsPage() {
  const user = await requireUser();
  const cycle = await getActiveCycle();
  if (!cycle) return null;

  const sheets = await prisma.goalSheet.findMany({
    where: {
      cycleId: cycle.id,
      status: "SUBMITTED",
      ...(user.role === "MANAGER" ? { user: { managerId: user.id } } : {}),
    },
    include: { user: true, goals: true },
    orderBy: { submittedAt: "asc" },
  });

  return (
    <div>
      <PageHeader
        title="Pending Approvals"
        subtitle={`${sheets.length} sheet(s) awaiting your review`}
      />

      {sheets.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-600">
          You're all caught up. Nothing pending.
        </div>
      ) : (
        <div className="grid gap-3">
          {sheets.map((s) => (
            <Link
              key={s.id}
              href={`/manager/sheets/${s.id}`}
              className="card flex items-center justify-between p-5 hover:shadow-md transition"
            >
              <div>
                <div className="text-base font-bold text-navy-900">{s.user.name}</div>
                <div className="text-xs text-slate-500">
                  {s.user.designation ?? s.user.email} · {s.goals.length} goals
                </div>
              </div>
              <div className="flex items-center gap-3">
                <SheetStatusPill status={s.status} />
                <span className="text-sm font-semibold text-navy-700">Review →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
