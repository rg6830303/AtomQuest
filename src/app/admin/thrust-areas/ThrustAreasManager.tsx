"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export function ThrustAreasManager({
  areas,
}: {
  areas: { id: string; name: string; goalCount: number }[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function add() {
    setError(null);
    if (!name.trim()) return;
    const res = await fetch("/api/admin/thrust-areas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d?.error || "Failed");
      return;
    }
    setName("");
    startTransition(() => router.refresh());
  }

  async function remove(id: string) {
    setError(null);
    const res = await fetch(`/api/admin/thrust-areas/${id}`, { method: "DELETE" });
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

      <div className="card p-4">
        <div className="flex gap-2">
          <input
            className="input"
            placeholder="New thrust area name…"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button onClick={add} disabled={pending} className="btn-primary whitespace-nowrap">
            + Add
          </button>
        </div>
      </div>

      <div className="card divide-y divide-slate-100">
        {areas.map((a) => (
          <div key={a.id} className="flex items-center justify-between p-4">
            <div>
              <div className="font-medium text-navy-900">{a.name}</div>
              <div className="text-xs text-slate-500">{a.goalCount} goal(s)</div>
            </div>
            <button onClick={() => remove(a.id)} disabled={a.goalCount > 0 || pending} className="btn-danger text-xs">
              Delete
            </button>
          </div>
        ))}
        {areas.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No thrust areas yet.</div>
        ) : null}
      </div>
    </div>
  );
}
