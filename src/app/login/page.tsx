import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { getSession } from "@/lib/session";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    if (session.role === "ADMIN") redirect("/admin");
    if (session.role === "MANAGER") redirect("/manager");
    redirect("/employee");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-slate-50 to-navy-50">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/"><Logo /></Link>
        <Link href="/" className="text-sm font-medium text-navy-700 hover:underline">
          ← Back home
        </Link>
      </header>

      <main className="mx-auto grid max-w-6xl gap-10 px-6 py-12 lg:grid-cols-2">
        <div className="hidden lg:block">
          <h1 className="text-3xl font-bold tracking-tight text-navy-900">Welcome back.</h1>
          <p className="mt-3 text-slate-600">
            Sign in to manage your goals, conduct check-ins, or administer the cycle.
          </p>

          <div className="mt-8 card p-5">
            <div className="text-sm font-semibold text-navy-900">Demo accounts</div>
            <div className="mt-2 text-xs text-slate-500">
              Use any of these. Password for all: <span className="font-mono">password123</span>
            </div>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                <div>
                  <div className="font-semibold text-navy-900">Employee</div>
                  <div className="text-xs text-slate-500">employee@atomquest.dev</div>
                </div>
                <span className="pill-blue">EMPLOYEE</span>
              </li>
              <li className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                <div>
                  <div className="font-semibold text-navy-900">Manager (L1)</div>
                  <div className="text-xs text-slate-500">manager@atomquest.dev</div>
                </div>
                <span className="pill-brand">MANAGER</span>
              </li>
              <li className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                <div>
                  <div className="font-semibold text-navy-900">Admin / HR</div>
                  <div className="text-xs text-slate-500">admin@atomquest.dev</div>
                </div>
                <span className="pill-amber">ADMIN</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-xl font-bold text-navy-900">Sign in</h2>
          <p className="mt-1 text-sm text-slate-600">
            Use a demo account or your provisioned credentials.
          </p>
          <LoginForm />
        </div>
      </main>
    </div>
  );
}
