"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { GoalStatus, Quarter, UomType } from "@prisma/client";
import { computeProgress } from "@/lib/scoring";
import { ProgressBar } from "@/components/ProgressBar";
import { GoalStatusPill } from "@/components/StatusPill";

type CI = {
  quarter: Quarter;
  actualValue: string | null;
  status: GoalStatus;
  employeeComment: string;
  managerComment: string;
};

type GoalRow = {
  id: string;
  title: string;
  uom: UomType;
  targetValue: string;
  unit: string;
  weightage: number;
  status: GoalStatus;
  thrustArea: string;
  checkins: CI[];
};

type Window = { q: Quarter; open: boolean; label: string };

export function CheckinsEditor({
  sheetId,
  goals: initial,
  windows,
}: {
  sheetId: string;
  goals: GoalRow[];
  windows: Window[];
}) {
  const router = useRouter();
  const [goals, setGoals] = useState(initial);
  const firstOpen = windows.find((w) => w.open)?.q ?? "Q1";
  const [active, setActive] = useState<Quarter>(firstOpen);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const activeWindow = windows.find((w) => w.q === active);
  const open = activeWindow?.open ?? false;

  function getCheckin(g: GoalRow, q: Quarter): CI {
    return (
      g.checkins.find((c) => c.quarter === q) ?? {
        quarter: q,
        actualValue: null,
        status: g.status,
        employeeComment: "",
        managerComment: "",
      }
    );
  }

  function setField(goalId: string, q: Quarter, key: keyof CI, value: string) {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;
        const existing = g.checkins.find((c) => c.quarter === q);
        const next: CI = existing
          ? { ...existing, [key]: value }
          : { quarter: q, actualValue: null, status: g.status, employeeComment: "", managerComment: "", [key]: value };
        return {
          ...g,
          checkins: existing
            ? g.checkins.map((c) => (c.quarter === q ? next : c))
            : [...g.checkins, next],
        };
      }),
    );
  }

  async function save() {
    setError(null);
    const payload = goals.map((g) => {
      const ci = getCheckin(g, active);
      return {
        goalId: g.id,
        quarter: active,
        actualValue: ci.actualValue,
        status: ci.status,
        employeeComment: ci.employeeComment,
      };
    });
    const res = await fetch(`/api/sheets/${sheetId}/checkins`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entries: payload }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d?.error || "Failed to save");
      return;
    }
    startTransition(() => router.refresh());
  }

  return (
    <div>
      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        {windows.map((w) => (
          <button
            key={w.q}
            onClick={() => setActive(w.q)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              active === w.q ? "bg-navy-900 text-white" : "bg-white text-navy-800 hover:bg-slate-50 border border-slate-200"
            }`}
          >
            {w.label}
            {w.open ? <span className="ml-2 pill-green">Open</span> : <span className="ml-2 pill-gray">Closed</span>}
          </button>
        ))}
      </div>

      {!open ? (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          The {active} window is currently closed. You can still view earlier check-ins, but updates are disabled.
        </div>
      ) : null}

      {error ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="space-y-3">
        {goals.map((g) => {
          const ci = getCheckin(g, active);
          const progress = computeProgress(g.uom, g.targetValue, ci.actualValue);
          return (
            <div key={g.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-navy-900">{g.title}</div>
                  <div className="text-xs text-slate-500">
                    {g.thrustArea} · Weight {g.weightage}% · Target {g.targetValue} {g.unit}
                  </div>
                </div>
                <GoalStatusPill status={ci.status} />
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <div>
                  <label className="label">Actual Achievement ({active})</label>
                  <input
                    type={g.uom === "TIMELINE" ? "date" : "text"}
                    className="input mt-1"
                    value={ci.actualValue ?? ""}
                    onChange={(e) => setField(g.id, active, "actualValue", e.target.value)}
                    disabled={!open}
                    placeholder="Enter actual"
                  />
                </div>
                <div>
                  <label className="label">Status</label>
                  <select
                    className="input mt-1"
                    value={ci.status}
                    onChange={(e) => setField(g.id, active, "status", e.target.value)}
                    disabled={!open}
                  >
                    <option value="NOT_STARTED">Not Started</option>
                    <option value="ON_TRACK">On Track</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="label">Computed progress</label>
                  <div className="mt-3">
                    <ProgressBar value={progress} />
                    <div className="mt-1 text-xs text-slate-500">
                      {Math.round(progress * 100)}% (vs target)
                    </div>
                  </div>
                </div>
                <div className="md:col-span-3">
                  <label className="label">Your comment</label>
                  <textarea
                    rows={2}
                    className="input mt-1"
                    value={ci.employeeComment}
                    onChange={(e) => setField(g.id, active, "employeeComment", e.target.value)}
                    disabled={!open}
                    placeholder="Optional context for your manager"
                  />
                </div>
                {ci.managerComment ? (
                  <div className="md:col-span-3 rounded-lg border border-navy-200 bg-navy-50 px-3 py-2 text-sm text-navy-800">
                    <span className="font-semibold">Manager check-in:</span> {ci.managerComment}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {open ? (
        <div className="mt-4 flex justify-end">
          <button onClick={save} disabled={pending} className="btn-primary">
            {pending ? "Saving…" : `Save ${active} update`}
          </button>
        </div>
      ) : null}
    </div>
  );
}
