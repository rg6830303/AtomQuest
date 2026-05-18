"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "@prisma/client";

type U = {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string | null;
  designation: string | null;
  managerId: string | null;
};

export function UsersManager({ users: initial }: { users: U[] }) {
  const router = useRouter();
  const [users, setUsers] = useState(initial);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // new user form
  const [nu, setNu] = useState({
    name: "",
    email: "",
    password: "password123",
    role: "EMPLOYEE" as Role,
    department: "",
    designation: "",
    managerId: "",
  });

  function update(id: string, key: keyof U, value: string | null) {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, [key]: value } : u)));
  }

  async function save(u: U) {
    setError(null);
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: u.name,
        role: u.role,
        department: u.department,
        designation: u.designation,
        managerId: u.managerId || null,
      }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d?.error || "Failed");
      return;
    }
    startTransition(() => router.refresh());
  }

  async function create() {
    setError(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...nu, managerId: nu.managerId || null }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d?.error || "Failed");
      return;
    }
    setNu({ ...nu, name: "", email: "" });
    startTransition(() => router.refresh());
  }

  const managers = users.filter((u) => u.role === "MANAGER" || u.role === "ADMIN");

  return (
    <div className="space-y-4">
      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      ) : null}

      <div className="card p-5">
        <div className="text-base font-bold text-navy-900">Add user</div>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <input className="input" placeholder="Name" value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} />
          <input className="input" placeholder="Email" value={nu.email} onChange={(e) => setNu({ ...nu, email: e.target.value })} />
          <input className="input" placeholder="Password" value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} />
          <select className="input" value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value as Role })}>
            <option value="EMPLOYEE">Employee</option>
            <option value="MANAGER">Manager</option>
            <option value="ADMIN">Admin</option>
          </select>
          <input className="input" placeholder="Department" value={nu.department} onChange={(e) => setNu({ ...nu, department: e.target.value })} />
          <input className="input" placeholder="Designation" value={nu.designation} onChange={(e) => setNu({ ...nu, designation: e.target.value })} />
          <select className="input" value={nu.managerId} onChange={(e) => setNu({ ...nu, managerId: e.target.value })}>
            <option value="">(No manager)</option>
            {managers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <div className="md:col-span-3 flex justify-end">
            <button className="btn-primary" onClick={create}>Create</button>
          </div>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="table-th">Name</th>
              <th className="table-th">Email</th>
              <th className="table-th">Role</th>
              <th className="table-th">Department</th>
              <th className="table-th">Designation</th>
              <th className="table-th">Manager</th>
              <th className="table-th"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="table-td">
                  <input className="input" value={u.name} onChange={(e) => update(u.id, "name", e.target.value)} />
                </td>
                <td className="table-td text-xs text-slate-500">{u.email}</td>
                <td className="table-td">
                  <select className="input" value={u.role} onChange={(e) => update(u.id, "role", e.target.value)}>
                    <option value="EMPLOYEE">Employee</option>
                    <option value="MANAGER">Manager</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </td>
                <td className="table-td">
                  <input className="input" value={u.department ?? ""} onChange={(e) => update(u.id, "department", e.target.value)} />
                </td>
                <td className="table-td">
                  <input className="input" value={u.designation ?? ""} onChange={(e) => update(u.id, "designation", e.target.value)} />
                </td>
                <td className="table-td">
                  <select
                    className="input"
                    value={u.managerId ?? ""}
                    onChange={(e) => update(u.id, "managerId", e.target.value || null)}
                  >
                    <option value="">—</option>
                    {managers.filter((m) => m.id !== u.id).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="table-td">
                  <button onClick={() => save(u)} disabled={pending} className="btn-ghost text-xs">
                    Save
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
