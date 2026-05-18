"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { GoalSheetStatus, UomType } from "@prisma/client";
import { UOM_LABELS, UOM_DESCRIPTIONS } from "@/lib/scoring";

type GoalRow = {
  id?: string;
  thrustAreaId: string;
  title: string;
  description: string;
  uom: UomType;
  targetValue: string;
  unit: string;
  weightage: number;
  sharedParentId?: string | null;
};

const MAX_GOALS = 8;

export function GoalsEditor({
  sheetId,
  editable,
  status,
  initialGoals,
  thrustAreas,
}: {
  sheetId: string;
  editable: boolean;
  status: GoalSheetStatus;
  initialGoals: GoalRow[];
  thrustAreas: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [goals, setGoals] = useState<GoalRow[]>(initialGoals);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const totalWeight = goals.reduce((s, g) => s + (Number(g.weightage) || 0), 0);
  const violations: string[] = [];
  if (goals.length === 0) violations.push("Add at least one goal.");
  if (goals.length > MAX_GOALS) violations.push(`Max ${MAX_GOALS} goals allowed.`);
  goals.forEach((g, i) => {
    if (!g.title.trim()) violations.push(`Goal ${i + 1}: title required.`);
    if (!g.thrustAreaId) violations.push(`Goal ${i + 1}: pick a thrust area.`);
    if (!g.targetValue) violations.push(`Goal ${i + 1}: target required.`);
    if (g.weightage < 10) violations.push(`Goal ${i + 1}: minimum weightage is 10%.`);
    if (g.weightage > 100) violations.push(`Goal ${i + 1}: max weightage is 100%.`);
  });
  if (totalWeight !== 100) violations.push(`Total weightage is ${totalWeight}% — must equal 100%.`);

  function update<K extends keyof GoalRow>(idx: number, key: K, value: GoalRow[K]) {
    setGoals((prev) => prev.map((g, i) => (i === idx ? { ...g, [key]: value } : g)));
  }

  function addGoal() {
    if (goals.length >= MAX_GOALS) return;
    setGoals((prev) => [
      ...prev,
      {
        thrustAreaId: thrustAreas[0]?.id || "",
        title: "",
        description: "",
        uom: "MIN_NUMERIC",
        targetValue: "",
        unit: "",
        weightage: 10,
      },
    ]);
  }

  function removeGoal(idx: number) {
    setGoals((prev) => prev.filter((_, i) => i !== idx));
  }

  async function save(submit: boolean) {
    setError(null);
    if (submit && violations.length > 0) {
      setError("Fix validation errors before submitting.");
      return;
    }
    const res = await fetch(`/api/sheets/${sheetId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goals, submit }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d?.error || "Failed to save.");
      return;
    }
    startTransition(() => router.refresh());
  }

  const readOnly = !editable;

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <span className="font-semibold text-navy-900">Total weightage:</span>{" "}
            <span className={totalWeight === 100 ? "font-semibold text-emerald-700" : "font-semibold text-amber-700"}>
              {totalWeight}%
            </span>
            <span className="text-slate-500"> / 100%</span>
          </div>
          <div className="text-sm text-slate-600">
            {goals.length}/{MAX_GOALS} goals · min 10% per goal
          </div>
          {!readOnly ? (
            <div className="flex gap-2">
              <button onClick={addGoal} disabled={goals.length >= MAX_GOALS} className="btn-ghost">
                + Add goal
              </button>
              <button onClick={() => save(false)} disabled={pending} className="btn-ghost">
                {pending ? "Saving…" : "Save draft"}
              </button>
              <button
                onClick={() => save(true)}
                disabled={pending || violations.length > 0}
                className="btn-primary"
              >
                Submit for approval
              </button>
            </div>
          ) : null}
        </div>

        {violations.length > 0 && !readOnly ? (
          <ul className="mt-3 list-disc rounded-lg border border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-800">
            {violations.map((v, i) => (
              <li key={i}>{v}</li>
            ))}
          </ul>
        ) : null}
        {error ? (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}
      </div>

      <div className="space-y-3">
        {goals.map((g, idx) => {
          const isShared = !!g.sharedParentId;
          return (
            <div key={g.id ?? idx} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Goal {idx + 1}
                  {isShared ? <span className="ml-2 pill-brand">Shared KPI</span> : null}
                </div>
                {!readOnly ? (
                  <button onClick={() => removeGoal(idx)} className="text-xs font-semibold text-red-600 hover:underline">
                    Remove
                  </button>
                ) : null}
              </div>

              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div>
                  <label className="label">Thrust Area</label>
                  <select
                    className="input mt-1"
                    value={g.thrustAreaId}
                    onChange={(e) => update(idx, "thrustAreaId", e.target.value)}
                    disabled={readOnly || isShared}
                  >
                    <option value="">Select…</option>
                    {thrustAreas.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Goal Title</label>
                  <input
                    className="input mt-1"
                    value={g.title}
                    onChange={(e) => update(idx, "title", e.target.value)}
                    disabled={readOnly || isShared}
                    placeholder="E.g. Achieve quarterly revenue target"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Description</label>
                  <textarea
                    className="input mt-1"
                    rows={2}
                    value={g.description}
                    onChange={(e) => update(idx, "description", e.target.value)}
                    disabled={readOnly || isShared}
                  />
                </div>
                <div>
                  <label className="label">Unit of Measurement</label>
                  <select
                    className="input mt-1"
                    value={g.uom}
                    onChange={(e) => update(idx, "uom", e.target.value as UomType)}
                    disabled={readOnly || isShared}
                  >
                    {(Object.keys(UOM_LABELS) as UomType[]).map((u) => (
                      <option key={u} value={u}>
                        {UOM_LABELS[u]}
                      </option>
                    ))}
                  </select>
                  <div className="mt-1 text-xs text-slate-500">{UOM_DESCRIPTIONS[g.uom]}</div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Target</label>
                    <input
                      className="input mt-1"
                      value={g.targetValue}
                      onChange={(e) => update(idx, "targetValue", e.target.value)}
                      disabled={readOnly || isShared}
                      placeholder={g.uom === "TIMELINE" ? "YYYY-MM-DD" : "Number"}
                      type={g.uom === "TIMELINE" ? "date" : "text"}
                    />
                  </div>
                  <div>
                    <label className="label">Unit (optional)</label>
                    <input
                      className="input mt-1"
                      value={g.unit}
                      onChange={(e) => update(idx, "unit", e.target.value)}
                      disabled={readOnly || isShared}
                      placeholder="INR, days, %"
                    />
                  </div>
                </div>
                <div>
                  <label className="label">Weightage (%)</label>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    className="input mt-1"
                    value={g.weightage}
                    onChange={(e) => update(idx, "weightage", Number(e.target.value))}
                    disabled={readOnly}
                  />
                  <div className="mt-1 text-xs text-slate-500">Minimum 10%</div>
                </div>
              </div>
            </div>
          );
        })}

        {goals.length === 0 ? (
          <div className="card p-10 text-center">
            <div className="text-base font-semibold text-navy-900">No goals yet.</div>
            <div className="mt-1 text-sm text-slate-600">Start by adding your first goal.</div>
            {!readOnly ? (
              <button onClick={addGoal} className="btn-primary mt-3 inline-flex">
                + Add goal
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {status === "APPROVED" || status === "LOCKED" ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Your goals have been approved and locked. Only Admin can unlock them.
        </div>
      ) : status === "SUBMITTED" ? (
        <div className="rounded-lg border border-navy-200 bg-navy-50 px-4 py-3 text-sm text-navy-800">
          Submitted. Awaiting manager review.
        </div>
      ) : null}
    </div>
  );
}
