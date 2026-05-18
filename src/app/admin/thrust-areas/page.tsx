import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { ThrustAreasManager } from "./ThrustAreasManager";

export default async function ThrustAreasPage() {
  await requireRole(["ADMIN"]);
  const areas = await prisma.thrustArea.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { goals: true } } },
  });
  return (
    <div>
      <PageHeader
        title="Thrust Areas"
        subtitle="Strategic pillars used when employees create goals."
      />
      <ThrustAreasManager
        areas={areas.map((a) => ({ id: a.id, name: a.name, goalCount: a._count.goals }))}
      />
    </div>
  );
}
