"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { GoalSheetStatus, GoalStatus, Quarter, UomType } from "@prisma/client";
import { UOM_LABELS, computeProgress } from "@/lib/scoring";
import { GoalStatusPill } from "@/components/StatusPill";
import { ProgressBar } from "@/components/ProgressBar";
import { QUARTERS, QUARTER_LABEL } from "@/lib/cycle";

type Goal = {
  id: string;
  thrustAreaId: string;
  title: string;
  description: string;
  uom: UomType;
  targetValue: string;
  unit: string;
  weightage: number;
  status: GoalStatus;
  currentAchievement: string;
  thrustAreaName: string;
  sharedParentId?: string | null;
};

type CI = {
  goalId: string;
  quarter: Quarter;
  actualValue: string | null;
  status: GoalStatus;
  employeeComment: string;
  managerComment: string;
};

type Sheet = {
  id: string;
  status: GoalSheetStatus;
  returnNote: string;
  employeeName: string;
  goals: Goal[];
  checkins: CI[];
};

export function ManagerReview({
  sheet,
  thrustAreas,
}: {
  sheet: Sheet;
  thrustAreas: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [goals, setGoals] = useState<Goal[]>(sheet.goals);
  const [note, setNote] = useState(sheet.returnNote);
  const [activeQ, setActiveQ] = useState<Quarter>("Q1");
  const [comments, setComments] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const canEdit = sheet.status === "SUBMITTED";
  const total = goals.reduce((s, g) => s + g.weightage, 0);
  const violations: string[] = [];
  if (total !== 100) violations.push(`Total weightage is ${total}% — must equal 100%.`);
  if (goals.some((g) => g.weightage < 10)) violations.push("Minimum 10% per goal.");
  if (goals.length > 8) violations.push("Max 8 goals allowed.");

  function update<K extends keyof Goal>(idx: number, key: K, value: Goal[K]) {
    setGoals((prev) => prev.map((g, i) => (i === idx ? { ...g, [key]: value } : g)));
  }

  async function patchSheet(action: "save" | "approve" | "return") {
    setError(null);
    setInfo(null);
    if (action !== "return" && violations.length) {
      setError("Fix validation errors first.");
      return;
    }
    const res = await fetch(`/api/manager/sheets/${sheet.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        goals: goals.map(({ id, weightage, targetValue, title, description, uom, unit, thrustAreaId }) => ({
          id,
          weightage,
          targetValue,
          title,
          description,
          uom,
          unit,
          thrustAreaId,
        })),
        returnNote: note,
      }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d?.error || "Failed");
      return;
    }
    setInfo(action === "approve" ? "Sheet approved & locked." : action === "return" ? "Returned for rework." : "Changes saved.");
    startTransition(() => router.refresh());
  }

  function getCheckin(goalId: string, q: Quarter): CI | null {
    return sheet.checkins.find((c) => c.goalId === goalId && c.quarter === q) ?? null;
  }

  async function saveManagerComment(goalId: string) {
    const text = comments[goalId];
    if (!text || !text.trim()) return;
    const res = await fetch(`/api/manager/checkins`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sheetId: sheet.id, goalId, quarter: activeQ, managerComment: text }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d?.error || "Failed to save comment");
      return;
    }
    setComments((c) => ({ ...c, [goalId]: "" }));
    startTransition(() => router.refresh());
  }

  return (
    <div className="space-y-5">
      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      ) : null}
      {info ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{info}</div>
      ) : null}

      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <span className="font-semibold text-navy-900">Total weightage:</span>{" "}
            <span className={total === 100 ? "text-emerald-700 font-semibold" : "text-amber-700 font-semibold"}>{total}%</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {canEdit ? (
              <>
                <button onClick={() => patchSheet("save")} disabled={pending} className="btn-ghost">
                  Save edits
                </button>
                <button onClick={() => patchSheet("return")} disabled={pending} className="btn-danger">
                  Return for rework
                </button>
                <button onClick={() => patchSheet("approve")} disabled={pending || violations.length > 0} className="btn-primary">
                  Approve & lock
                </button>
              </>
            ) : (
              <span className="text-xs text-slate-500">
                Approvals are only available on SUBMITTED sheets.
              </span>
            )}
          </div>
        </div>

        {canEdit ? (
          <div className="mt-3">
            <label className="label">Note (used if returning for rework)</label>
            <textarea
              rows={2}
              className="input mt-1"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional — explain what needs to change"
            />
          </div>
        ) : null}

        {violations.length > 0 ? (
          <ul className="mt-3 list-disc rounded-lg border border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-800">
            {violations.map((v, i) => (
              <li key={i}>{v}</li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="table-th">#</th>
              <th className="table-th">Goal</th>
              <th className="table-th">Thrust Area</th>
              <th className="table-th">UoM</th>
              <th className="table-th">Target</th>
              <th className="table-th">Weight (%)</th>
              <th className="table-th">Achievement</th>
              <th className="table-th">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {goals.map((g, idx) => {
              const p = computeProgress(g.uom, g.targetValue, g.currentAchievement);
              return (
                <tr key={g.id}>
                  <td className="table-td">{idx + 1}</td>
                  <td className="table-td">
                    {canEdit ? (
                      <input
                        className="input"
                        value={g.title}
                        onChange={(e) => update(idx, "title", e.target.value)}
                        disabled={!!g.sharedParentId}
                      />
                    ) : (
                      <div>
                        <div className="font-medium">{g.title}</div>
                        <div className="text-xs text-slate-500">{g.description}</div>
                      </div>
                    )}
                  </td>
                  <td className="table-td">
                    {canEdit ? (
                      <select
                        className="input"
                        value={g.thrustAreaId}
                        onChange={(e) => update(idx, "thrustAreaId", e.target.value)}
                        disabled={!!g.sharedParentId}
                      >
                        {thrustAreas.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      g.thrustAreaName
                    )}
                  </td>
                  <td className="table-td">
                    {canEdit ? (
                      <select
                        className="input"
                        value={g.uom}
                        onChange={(e) => update(idx, "uom", e.target.value as UomType)}
                        disabled={!!g.sharedParentId}
                      >
                        {(Object.keys(UOM_LABELS) as UomType[]).map((u) => (
                          <option key={u} value={u}>
                            {UOM_LABELS[u]}
                          </option>
                        ))}
                      </select>
                    ) : (
                      UOM_LABELS[g.uom]
                    )}
                  </td>
                  <td className="table-td">
                    {canEdit ? (
                      <input
                        className="input"
                        value={g.targetValue}
                        onChange={(e) => update(idx, "targetValue", e.target.value)}
                        disabled={!!g.sharedParentId}
                      />
                    ) : (
                      <>{g.targetValue} {g.unit}</>
                    )}
                  </td>
                  <td className="table-td">
                    {canEdit ? (
                      <input
                        type="number"
                        min={10}
                        max={100}
                        className="input w-20"
                        value={g.weightage}
                        onChange={(e) => update(idx, "weightage", Number(e.target.value))}
                      />
                    ) : (
                      `${g.weightage}%`
                    )}
                  </td>
                  <td className="table-td w-40">
                    <div className="text-xs">{g.currentAchievement || "—"}</div>
                    <ProgressBar value={p} className="mt-1" />
                  </td>
                  <td className="table-td">
                    <GoalStatusPill status={g.status} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {sheet.status === "APPROVED" || sheet.status === "LOCKED" ? (
        <div className="card p-5">
          <div className="text-base font-bold text-navy-900">Quarterly Check-in (Manager)</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {QUARTERS.map((q) => (
              <button
                key={q}
                onClick={() => setActiveQ(q)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                  activeQ === q
                    ? "bg-navy-900 text-white"
                    : "bg-white text-navy-800 hover:bg-slate-50 border border-slate-200"
                }`}
              >
                {QUARTER_LABEL[q]}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-3">
            {goals.map((g) => {
              const ci = getCheckin(g.id, activeQ);
              return (
                <div key={g.id} className="rounded-lg border border-slate-200 p-4">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold text-navy-900">{g.title}</div>
                    <span className="text-xs text-slate-500">
                      Planned: <span className="font-mono">{g.targetValue}</span> · Actual:{" "}
                      <span className="font-mono">{ci?.actualValue ?? "—"}</span>
                    </span>
                  </div>
                  {ci?.employeeComment ? (
                    <div className="mt-2 text-xs text-slate-600">
                      <span className="font-semibold">Employee:</span> {ci.employeeComment}
                    </div>
                  ) : null}
                  {ci?.managerComment ? (
                    <div className="mt-2 rounded-lg border border-navy-200 bg-navy-50 px-3 py-2 text-xs text-navy-800">
                      <span className="font-semibold">Your check-in:</span> {ci.managerComment}
                    </div>
                  ) : null}
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <textarea
                      rows={2}
                      className="input"
                      placeholder={`Add ${activeQ} check-in comment…`}
                      value={comments[g.id] ?? ""}
                      onChange={(e) => setComments((c) => ({ ...c, [g.id]: e.target.value }))}
                    />
                    <button
                      onClick={() => saveManagerComment(g.id)}
                      disabled={!comments[g.id]?.trim()}
                      className="btn-primary self-stretch sm:self-end"
                    >
                      Save
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
