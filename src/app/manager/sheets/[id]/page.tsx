import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { SheetStatusPill } from "@/components/StatusPill";
import { ManagerReview } from "./ManagerReview";

export default async function ManagerSheetPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const user = await requireUser();

  const sheet = await prisma.goalSheet.findUnique({
    where: { id },
    include: {
      user: true,
      cycle: true,
      goals: { include: { thrustArea: true }, orderBy: { createdAt: "asc" } },
      checkins: true,
    },
  });
  if (!sheet) notFound();

  if (user.role === "MANAGER" && sheet.user.managerId !== user.id) {
    return (
      <div className="card p-6 text-sm text-slate-700">
        You don't have access to this sheet.
      </div>
    );
  }

  const thrustAreas = await prisma.thrustArea.findMany({ orderBy: { name: "asc" } });

  return (
    <div>
      <PageHeader
        title={`${sheet.user.name} — Goal Sheet`}
        subtitle={`${sheet.cycle.name} · ${sheet.user.designation ?? sheet.user.email}`}
        actions={
          <div className="flex items-center gap-2">
            <SheetStatusPill status={sheet.status} />
            <Link href="/manager/approvals" className="btn-ghost">
              ← Back to approvals
            </Link>
          </div>
        }
      />

      <ManagerReview
        sheet={{
          id: sheet.id,
          status: sheet.status,
          returnNote: sheet.returnNote ?? "",
          employeeName: sheet.user.name,
          goals: sheet.goals.map((g) => ({
            id: g.id,
            thrustAreaId: g.thrustAreaId,
            title: g.title,
            description: g.description ?? "",
            uom: g.uom,
            targetValue: g.targetValue,
            unit: g.unit ?? "",
            weightage: g.weightage,
            status: g.status,
            currentAchievement: g.currentAchievement ?? "",
            thrustAreaName: g.thrustArea.name,
            sharedParentId: g.sharedParentId,
          })),
          checkins: sheet.checkins.map((c) => ({
            goalId: c.goalId,
            quarter: c.quarter,
            actualValue: c.actualValue,
            status: c.status,
            employeeComment: c.employeeComment ?? "",
            managerComment: c.managerComment ?? "",
          })),
        }}
        thrustAreas={thrustAreas.map((t) => ({ id: t.id, name: t.name }))}
      />
    </div>
  );
}
