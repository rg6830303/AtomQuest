import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { CycleManager } from "./CycleManager";

export default async function CyclesPage() {
  await requireRole(["ADMIN"]);
  const cycles = await prisma.cycle.findMany({ orderBy: { year: "desc" } });
  return (
    <div>
      <PageHeader
        title="Cycles & Windows"
        subtitle="Control goal-setting and quarterly check-in windows for each cycle."
      />
      <CycleManager
        cycles={cycles.map((c) => ({
          id: c.id,
          name: c.name,
          year: c.year,
          active: c.active,
          goalSettingOpen: c.goalSettingOpen,
          q1Open: c.q1Open,
          q2Open: c.q2Open,
          q3Open: c.q3Open,
          q4Open: c.q4Open,
        }))}
      />
    </div>
  );
}
