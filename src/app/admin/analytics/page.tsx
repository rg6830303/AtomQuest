import { prisma } from "@/lib/prisma";
import { getActiveCycle, QUARTERS } from "@/lib/cycle";
import { requireRole } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { computeProgress, UOM_LABELS } from "@/lib/scoring";
import { AnalyticsCharts } from "./AnalyticsCharts";

export default async function AnalyticsPage() {
  await requireRole(["ADMIN"]);
  const cycle = await getActiveCycle();
  if (!cycle) return <div>No active cycle.</div>;

  const sheets = await prisma.goalSheet.findMany({
    where: { cycleId: cycle.id },
    include: {
      user: { include: { manager: true } },
      goals: { include: { thrustArea: true, checkins: true } },
    },
  });

  // Thrust area distribution (count of goals)
  const thrustMap = new Map<string, number>();
  for (const s of sheets) for (const g of s.goals) thrustMap.set(g.thrustArea.name, (thrustMap.get(g.thrustArea.name) ?? 0) + 1);
  const thrustData = [...thrustMap.entries()].map(([name, value]) => ({ name, value }));

  // UoM distribution
  const uomMap = new Map<string, number>();
  for (const s of sheets) for (const g of s.goals) uomMap.set(UOM_LABELS[g.uom], (uomMap.get(UOM_LABELS[g.uom]) ?? 0) + 1);
  const uomData = [...uomMap.entries()].map(([name, value]) => ({ name, value }));

  // QoQ trend — average progress per quarter (based on quarter's actuals)
  const qoq = QUARTERS.map((q) => {
    let totalW = 0;
    let weighted = 0;
    for (const s of sheets) {
      for (const g of s.goals) {
        const c = g.checkins.find((x) => x.quarter === q);
        const actual = c?.actualValue ?? null;
        const p = actual ? computeProgress(g.uom, g.targetValue, actual) : 0;
        totalW += g.weightage;
        weighted += p * g.weightage;
      }
    }
    return { quarter: q, progress: totalW ? Math.round((weighted / totalW) * 100) : 0 };
  });

  // Manager effectiveness — % of check-ins commented per manager
  const managerMap = new Map<string, { manager: string; total: number; commented: number }>();
  for (const s of sheets) {
    const mgr = s.user.manager?.name ?? "Unassigned";
    const entry = managerMap.get(mgr) ?? { manager: mgr, total: 0, commented: 0 };
    for (const g of s.goals) {
      entry.total += g.checkins.length; // total check-ins on this person
      entry.commented += g.checkins.filter((c) => c.managerComment).length;
    }
    managerMap.set(mgr, entry);
  }
  const managerData = [...managerMap.values()].map((m) => ({
    manager: m.manager,
    rate: m.total ? Math.round((m.commented / m.total) * 100) : 0,
    commented: m.commented,
    total: m.total,
  }));

  // Department progress heat-ish
  const deptMap = new Map<string, { total: number; w: number; pw: number }>();
  for (const s of sheets) {
    const d = s.user.department ?? "Unassigned";
    const entry = deptMap.get(d) ?? { total: 0, w: 0, pw: 0 };
    for (const g of s.goals) {
      entry.total += 1;
      entry.w += g.weightage;
      entry.pw += computeProgress(g.uom, g.targetValue, g.currentAchievement) * g.weightage;
    }
    deptMap.set(d, entry);
  }
  const deptData = [...deptMap.entries()].map(([dept, v]) => ({
    dept,
    goals: v.total,
    progress: v.w ? Math.round((v.pw / v.w) * 100) : 0,
  }));

  return (
    <div>
      <PageHeader title="Analytics" subtitle={`${cycle.name} · QoQ & distribution insights`} />
      <AnalyticsCharts
        thrust={thrustData}
        uom={uomData}
        qoq={qoq}
        manager={managerData}
        dept={deptData}
      />
    </div>
  );
}
