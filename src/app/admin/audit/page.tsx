import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { formatDate } from "@/lib/utils";

const ACTION_TONE: Record<string, string> = {
  SHEET_SUBMIT: "pill-blue",
  SHEET_APPROVE: "pill-green",
  SHEET_RETURN: "pill-amber",
  SHEET_MANAGER_EDIT: "pill-amber",
  SHEET_UNLOCK: "pill-red",
  SHEET_RELOCK: "pill-brand",
  CHECKIN_SAVE: "pill-blue",
  CHECKIN_MANAGER_COMMENT: "pill-brand",
  SHARED_GOAL_CREATE: "pill-brand",
};

export default async function AuditPage() {
  await requireRole(["ADMIN"]);
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
    include: { actor: { select: { name: true, role: true, email: true } } },
  });

  return (
    <div>
      <PageHeader
        title="Audit Trail"
        subtitle="Who changed what and when — across sheets, check-ins, and admin actions."
      />

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="table-th">When</th>
              <th className="table-th">Actor</th>
              <th className="table-th">Action</th>
              <th className="table-th">Entity</th>
              <th className="table-th">Entity ID</th>
              <th className="table-th">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="table-td text-xs">{formatDate(l.createdAt)} · {l.createdAt.toLocaleTimeString()}</td>
                <td className="table-td">
                  <div className="font-medium">{l.actor.name}</div>
                  <div className="text-xs text-slate-500">{l.actor.role} · {l.actor.email}</div>
                </td>
                <td className="table-td">
                  <span className={ACTION_TONE[l.action] ?? "pill-gray"}>{l.action}</span>
                </td>
                <td className="table-td text-xs">{l.entity}</td>
                <td className="table-td font-mono text-xs">{l.entityId}</td>
                <td className="table-td font-mono text-xs text-slate-500">
                  {l.meta ? JSON.stringify(l.meta) : "—"}
                </td>
              </tr>
            ))}
            {logs.length === 0 ? (
              <tr><td className="table-td" colSpan={6}>
                <div className="py-6 text-center text-sm text-slate-500">No audit entries yet.</div>
              </td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
