"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Cycle = {
  id: string;
  name: string;
  year: number;
  active: boolean;
  goalSettingOpen: boolean;
  q1Open: boolean;
  q2Open: boolean;
  q3Open: boolean;
  q4Open: boolean;
};

export function CycleManager({ cycles: initial }: { cycles: Cycle[] }) {
  const router = useRouter();
  const [cycles, setCycles] = useState(initial);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function save(c: Cycle) {
    setError(null);
    const res = await fetch(`/api/admin/cycles/${c.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(c),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d?.error || "Failed");
      return;
    }
    startTransition(() => router.refresh());
  }

  function update(id: string, key: keyof Cycle, val: boolean) {
    setCycles((prev) => prev.map((c) => (c.id === id ? { ...c, [key]: val } : c)));
  }

  async function createCycle() {
    setError(null);
    const year = Math.max(...cycles.map((c) => c.year), new Date().getFullYear()) + 1;
    const res = await fetch("/api/admin/cycles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: `FY ${year}`, year }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d?.error || "Failed");
      return;
    }
    startTransition(() => router.refresh());
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      ) : null}

      <div className="flex justify-end">
        <button onClick={createCycle} className="btn-primary">+ New cycle</button>
      </div>

      <div className="space-y-3">
        {cycles.map((c) => (
          <div key={c.id} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold text-navy-900">{c.name}</div>
                <div className="text-xs text-slate-500">Year {c.year}</div>
              </div>
              <div className="flex items-center gap-2">
                {c.active ? <span className="pill-green">Active</span> : <span className="pill-gray">Inactive</span>}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <Toggle label="Active" value={c.active} onChange={(v) => update(c.id, "active", v)} />
              <Toggle label="Goal Setting" value={c.goalSettingOpen} onChange={(v) => update(c.id, "goalSettingOpen", v)} />
              <Toggle label="Q1 (July)" value={c.q1Open} onChange={(v) => update(c.id, "q1Open", v)} />
              <Toggle label="Q2 (Oct)" value={c.q2Open} onChange={(v) => update(c.id, "q2Open", v)} />
              <Toggle label="Q3 (Jan)" value={c.q3Open} onChange={(v) => update(c.id, "q3Open", v)} />
              <Toggle label="Q4 (Mar/Apr)" value={c.q4Open} onChange={(v) => update(c.id, "q4Open", v)} />
            </div>

            <div className="mt-4 flex justify-end">
              <button onClick={() => save(c)} disabled={pending} className="btn-primary">
                Save cycle
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-sm ${value ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-white"}`}>
      <span className="font-medium text-navy-900">{label}</span>
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4"
      />
    </label>
  );
}
