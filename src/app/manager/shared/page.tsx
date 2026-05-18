import { prisma } from "@/lib/prisma";
import { getActiveCycle } from "@/lib/cycle";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { SharedGoalCreator } from "./SharedGoalCreator";

export default async function SharedGoalsPage() {
  const user = await requireUser();
  const cycle = await getActiveCycle();
  if (!cycle) return null;

  const reports = await prisma.user.findMany({
    where: user.role === "ADMIN" ? { role: { in: ["EMPLOYEE", "MANAGER"] } } : { managerId: user.id },
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true, department: true, designation: true },
  });
  const thrustAreas = await prisma.thrustArea.findMany({ orderBy: { name: "asc" } });

  const existing = await prisma.goal.findMany({
    where: {
      sheet: { cycleId: cycle.id },
      sharedParentId: null,
      sharedChildren: { some: {} },
    },
    include: {
      thrustArea: true,
      sheet: { include: { user: true } },
      sharedChildren: { include: { sheet: { include: { user: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="Shared Goals"
        subtitle="Push a departmental KPI to multiple employees. Recipients can only adjust weightage."
      />

      <SharedGoalCreator
        cycleId={cycle.id}
        reports={reports}
        thrustAreas={thrustAreas.map((t) => ({ id: t.id, name: t.name }))}
      />

      <div className="mt-6 card">
        <div className="border-b border-slate-200 p-4">
          <div className="text-base font-bold text-navy-900">Existing shared goals</div>
        </div>
        {existing.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No shared goals yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {existing.map((g) => (
              <div key={g.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-navy-900">{g.title}</div>
                    <div className="text-xs text-slate-500">
                      {g.thrustArea.name} · Owner: {g.sheet.user.name} · Target: {g.targetValue} {g.unit ?? ""}
                    </div>
                  </div>
                  <span className="pill-brand">{g.sharedChildren.length} recipient(s)</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {g.sharedChildren.map((c) => (
                    <span key={c.id} className="pill-gray">
                      {c.sheet.user.name} · {c.weightage}%
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
