import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getActiveCycle } from "@/lib/cycle";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { SheetStatusPill } from "@/components/StatusPill";
import { GoalsEditor } from "./GoalsEditor";

export default async function MyGoalSheetPage() {
  const user = await requireUser();
  const cycle = await getActiveCycle();
  if (!cycle) redirect("/employee");

  let sheet = await prisma.goalSheet.findUnique({
    where: { userId_cycleId: { userId: user.id, cycleId: cycle.id } },
    include: { goals: { include: { thrustArea: true }, orderBy: { createdAt: "asc" } } },
  });

  if (!sheet) {
    sheet = await prisma.goalSheet.create({
      data: { userId: user.id, cycleId: cycle.id, status: "DRAFT" },
      include: { goals: { include: { thrustArea: true } } },
    });
  }

  const thrustAreas = await prisma.thrustArea.findMany({ orderBy: { name: "asc" } });

  const editable =
    (sheet.status === "DRAFT" || sheet.status === "RETURNED") && cycle.goalSettingOpen;

  return (
    <div>
      <PageHeader
        title="My Goal Sheet"
        subtitle={`${cycle.name} · ${user.department ?? ""}`}
        actions={<SheetStatusPill status={sheet.status} />}
      />

      {sheet.returnNote ? (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span className="font-semibold">Manager note:</span> {sheet.returnNote}
        </div>
      ) : null}

      {!cycle.goalSettingOpen && (sheet.status === "DRAFT" || sheet.status === "RETURNED") ? (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          The goal-setting window is currently closed by Admin. You can review goals but not edit.
        </div>
      ) : null}

      <GoalsEditor
        sheetId={sheet.id}
        editable={editable}
        status={sheet.status}
        initialGoals={sheet.goals.map((g) => ({
          id: g.id,
          thrustAreaId: g.thrustAreaId,
          title: g.title,
          description: g.description ?? "",
          uom: g.uom,
          targetValue: g.targetValue,
          unit: g.unit ?? "",
          weightage: g.weightage,
          sharedParentId: g.sharedParentId,
        }))}
        thrustAreas={thrustAreas.map((t) => ({ id: t.id, name: t.name }))}
      />
    </div>
  );
}
