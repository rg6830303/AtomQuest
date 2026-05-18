import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getActiveCycle, QUARTERS, QUARTER_LABEL, quarterIsOpen } from "@/lib/cycle";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { SheetStatusPill } from "@/components/StatusPill";
import { CheckinsEditor } from "./CheckinsEditor";

export default async function CheckinsPage() {
  const user = await requireUser();
  const cycle = await getActiveCycle();
  if (!cycle) redirect("/employee");

  const sheet = await prisma.goalSheet.findUnique({
    where: { userId_cycleId: { userId: user.id, cycleId: cycle.id } },
    include: {
      goals: { include: { thrustArea: true }, orderBy: { createdAt: "asc" } },
      checkins: true,
    },
  });

  if (!sheet || (sheet.status !== "APPROVED" && sheet.status !== "LOCKED")) {
    return (
      <div>
        <PageHeader title="Quarterly Check-ins" subtitle={cycle.name} />
        <div className="card p-8 text-center text-sm text-slate-600">
          {sheet ? (
            <>
              Your sheet status is <SheetStatusPill status={sheet.status} />. Check-ins open after manager approval.
            </>
          ) : (
            "You don't have a goal sheet yet for this cycle."
          )}
        </div>
      </div>
    );
  }

  const windows = QUARTERS.map((q) => ({ q, open: quarterIsOpen(cycle, q), label: QUARTER_LABEL[q] }));

  return (
    <div>
      <PageHeader
        title="Quarterly Check-ins"
        subtitle={`${cycle.name} · log planned vs. actual achievement`}
        actions={<SheetStatusPill status={sheet.status} />}
      />

      <CheckinsEditor
        sheetId={sheet.id}
        windows={windows}
        goals={sheet.goals.map((g) => ({
          id: g.id,
          title: g.title,
          uom: g.uom,
          targetValue: g.targetValue,
          unit: g.unit ?? "",
          weightage: g.weightage,
          status: g.status,
          thrustArea: g.thrustArea.name,
          checkins: sheet.checkins
            .filter((c) => c.goalId === g.id)
            .map((c) => ({
              quarter: c.quarter,
              actualValue: c.actualValue,
              status: c.status,
              employeeComment: c.employeeComment ?? "",
              managerComment: c.managerComment ?? "",
            })),
        }))}
      />
    </div>
  );
}
