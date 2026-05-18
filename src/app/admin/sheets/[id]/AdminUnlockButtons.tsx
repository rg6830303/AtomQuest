"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { GoalSheetStatus } from "@prisma/client";

export function AdminUnlockButtons({
  sheetId,
  status,
}: {
  sheetId: string;
  status: GoalSheetStatus;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function call(action: "unlock" | "relock") {
    setError(null);
    setInfo(null);
    const res = await fetch(`/api/admin/sheets/${sheetId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d?.error || "Failed");
      return;
    }
    setInfo(action === "unlock" ? "Sheet unlocked — employee can edit again." : "Sheet re-locked.");
    startTransition(() => router.refresh());
  }

  if (status !== "APPROVED" && status !== "LOCKED" && status !== "DRAFT") return null;

  return (
    <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="text-sm text-slate-600">
        Admin overrides for goal lifecycle. All actions are written to the audit trail.
      </div>
      <div className="flex gap-2">
        {(status === "APPROVED" || status === "LOCKED") && (
          <button onClick={() => call("unlock")} disabled={pending} className="btn-danger">
            Unlock goals
          </button>
        )}
        {status === "DRAFT" && (
          <button onClick={() => call("relock")} disabled={pending} className="btn-ghost">
            Re-lock (mark approved)
          </button>
        )}
      </div>
      {error ? <div className="w-full text-sm text-red-700">{error}</div> : null}
      {info ? <div className="w-full text-sm text-emerald-700">{info}</div> : null}
    </div>
  );
}
