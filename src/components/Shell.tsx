import Link from "next/link";
import { Logo } from "./Logo";
import type { Role } from "@prisma/client";

type NavItem = { href: string; label: string; icon?: React.ReactNode };

const NAV: Record<Role, NavItem[]> = {
  EMPLOYEE: [
    { href: "/employee", label: "Dashboard" },
    { href: "/employee/goals", label: "My Goal Sheet" },
    { href: "/employee/checkins", label: "Quarterly Check-ins" },
  ],
  MANAGER: [
    { href: "/manager", label: "Team Dashboard" },
    { href: "/manager/approvals", label: "Approvals" },
    { href: "/manager/checkins", label: "Team Check-ins" },
    { href: "/manager/shared", label: "Shared Goals" },
  ],
  ADMIN: [
    { href: "/admin", label: "Overview" },
    { href: "/admin/cycles", label: "Cycles & Windows" },
    { href: "/admin/users", label: "Users" },
    { href: "/admin/thrust-areas", label: "Thrust Areas" },
    { href: "/admin/reports", label: "Reports" },
    { href: "/admin/analytics", label: "Analytics" },
    { href: "/admin/audit", label: "Audit Trail" },
  ],
};

const ROLE_LABEL: Record<Role, string> = {
  EMPLOYEE: "Employee",
  MANAGER: "Manager",
  ADMIN: "Admin / HR",
};

const ROLE_COLOR: Record<Role, string> = {
  EMPLOYEE: "pill-blue",
  MANAGER: "pill-brand",
  ADMIN: "pill-amber",
};

export function Shell({
  user,
  children,
}: {
  user: { name: string; email: string; role: Role; department?: string | null };
  children: React.ReactNode;
}) {
  const nav = NAV[user.role];
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="hidden lg:flex lg:flex-col lg:gap-1 border-r border-slate-200 bg-white px-4 py-5">
        <div className="px-2 pb-4">
          <Logo />
        </div>
        <div className="px-2 pb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Menu
        </div>
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-lg px-3 py-2 text-sm font-medium text-navy-700 hover:bg-slate-100"
          >
            {item.label}
          </Link>
        ))}
        <div className="mt-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <div className="font-semibold text-navy-900">{user.name}</div>
          <div className="truncate">{user.email}</div>
          <div className="mt-2 flex items-center justify-between">
            <span className={ROLE_COLOR[user.role]}>{ROLE_LABEL[user.role]}</span>
            <form action="/api/auth/logout" method="post">
              <button className="text-xs font-semibold text-navy-700 hover:text-navy-900">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur lg:px-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="hidden text-sm text-slate-600 lg:block">
            {user.department ? `Department: ${user.department}` : ""}
          </div>
          <div className="flex items-center gap-3">
            <span className={ROLE_COLOR[user.role]}>{ROLE_LABEL[user.role]}</span>
            <div className="hidden text-right text-xs leading-tight md:block">
              <div className="font-semibold text-navy-900">{user.name}</div>
              <div className="text-slate-500">{user.email}</div>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-sm font-semibold text-white">
              {user.name
                .split(" ")
                .map((s) => s[0])
                .slice(0, 2)
                .join("")}
            </div>
          </div>
        </header>

        <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium text-navy-700 hover:bg-slate-100"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>

        <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500 lg:px-8">
          AtomQuest Goal Portal · built for AtomQuest Hackathon 1.0
        </footer>
      </div>
    </div>
  );
}
