"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { UomType } from "@prisma/client";
import { UOM_LABELS } from "@/lib/scoring";

type User = { id: string; name: string; email: string; department: string | null; designation: string | null };

export function SharedGoalCreator({
  cycleId,
  reports,
  thrustAreas,
}: {
  cycleId: string;
  reports: User[];
  thrustAreas: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [thrustAreaId, setThrustAreaId] = useState(thrustAreas[0]?.id ?? "");
  const [uom, setUom] = useState<UomType>("MIN_NUMERIC");
  const [target, setTarget] = useState("");
  const [unit, setUnit] = useState("");
  const [weightage, setWeightage] = useState(20);
  const [primaryOwnerId, setPrimaryOwnerId] = useState(reports[0]?.id ?? "");
  const [recipientIds, setRecipientIds] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  function toggle(id: string) {
    setRecipientIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function submit() {
    setError(null);
    setInfo(null);
    if (!title || !target || !primaryOwnerId || recipientIds.length === 0) {
      setError("Fill in title, target, primary owner, and at least one recipient.");
      return;
    }
    const res = await fetch("/api/manager/shared", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cycleId,
        title,
        description,
        thrustAreaId,
        uom,
        targetValue: target,
        unit,
        weightage,
        primaryOwnerId,
        recipientIds,
      }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d?.error || "Failed");
      return;
    }
    setInfo(`Pushed shared goal to ${recipientIds.length} employee(s).`);
    setTitle("");
    setDescription("");
    setTarget("");
    setRecipientIds([]);
    startTransition(() => router.refresh());
  }

  return (
    <div className="card p-5">
      <div className="text-base font-bold text-navy-900">Create a shared KPI</div>
      <p className="mt-1 text-sm text-slate-600">
        Title and target will be read-only for recipients. Achievement updates by the primary owner sync to all.
      </p>

      {error ? (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      ) : null}
      {info ? (
        <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{info}</div>
      ) : null}

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div>
          <label className="label">Goal Title</label>
          <input className="input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label className="label">Thrust Area</label>
          <select className="input mt-1" value={thrustAreaId} onChange={(e) => setThrustAreaId(e.target.value)}>
            {thrustAreas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="label">Description</label>
          <textarea
            rows={2}
            className="input mt-1"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div>
          <label className="label">UoM</label>
          <select className="input mt-1" value={uom} onChange={(e) => setUom(e.target.value as UomType)}>
            {(Object.keys(UOM_LABELS) as UomType[]).map((u) => (
              <option key={u} value={u}>
                {UOM_LABELS[u]}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Target</label>
            <input
              className="input mt-1"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              type={uom === "TIMELINE" ? "date" : "text"}
            />
          </div>
          <div>
            <label className="label">Unit</label>
            <input className="input mt-1" value={unit} onChange={(e) => setUnit(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label">Default weightage (%)</label>
          <input
            type="number"
            min={10}
            max={100}
            className="input mt-1"
            value={weightage}
            onChange={(e) => setWeightage(Number(e.target.value))}
          />
        </div>
        <div>
          <label className="label">Primary owner (achievement source)</label>
          <select
            className="input mt-1"
            value={primaryOwnerId}
            onChange={(e) => setPrimaryOwnerId(e.target.value)}
          >
            {reports.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.email})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4">
        <div className="label">Recipients</div>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {reports.map((r) => (
            <label
              key={r.id}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm ${
                recipientIds.includes(r.id) ? "border-navy-400 bg-navy-50" : "border-slate-200 bg-white"
              }`}
            >
              <input
                type="checkbox"
                checked={recipientIds.includes(r.id)}
                onChange={() => toggle(r.id)}
                className="h-4 w-4"
              />
              <div>
                <div className="font-medium text-navy-900">{r.name}</div>
                <div className="text-xs text-slate-500">{r.designation ?? r.email}</div>
              </div>
            </label>
          ))}
        </div>
      </div>

      <div className="mt-5 flex justify-end">
        <button onClick={submit} disabled={pending} className="btn-primary">
          {pending ? "Pushing…" : "Push shared goal"}
        </button>
      </div>
    </div>
  );
}
