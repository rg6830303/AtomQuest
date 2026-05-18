import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { getSession } from "@/lib/session";

export default async function Landing() {
  const session = await getSession();
  if (session) {
    if (session.role === "ADMIN") redirect("/admin");
    if (session.role === "MANAGER") redirect("/manager");
    redirect("/employee");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-slate-50 to-navy-50">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <Link href="/login" className="btn-primary">
          Sign in
        </Link>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-12">
        <section className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="pill-brand">AtomQuest Hackathon 1.0</span>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-navy-900 sm:text-5xl">
              The structured way to set, align, and track
              <span className="text-brand-600"> employee goals.</span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-slate-600">
              A digital Goal Setting &amp; Tracking Portal that eliminates spreadsheets, surfaces
              real-time progress, and keeps every appraisal cycle audit-ready.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/login" className="btn-primary">
                Launch the portal →
              </Link>
              <Link href="/login" className="btn-ghost">
                View demo accounts
              </Link>
            </div>
            <div className="mt-8 grid max-w-md grid-cols-3 gap-3 text-center text-xs">
              <div className="card p-3">
                <div className="text-2xl font-bold text-navy-900">3</div>
                <div className="text-slate-500">Roles &amp; personas</div>
              </div>
              <div className="card p-3">
                <div className="text-2xl font-bold text-navy-900">4</div>
                <div className="text-slate-500">Quarterly check-ins</div>
              </div>
              <div className="card p-3">
                <div className="text-2xl font-bold text-navy-900">100%</div>
                <div className="text-slate-500">Weightage enforced</div>
              </div>
            </div>
          </div>

          <div className="card relative overflow-hidden p-6">
            <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-200 blur-3xl" />
            <div className="relative">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Sample goal sheet
              </div>
              <div className="mt-2 text-lg font-bold text-navy-900">Esha Employee · FY 2026</div>
              <div className="mt-1 text-xs text-slate-500">Sales · Account Executive</div>

              {[
                { t: "Quarterly Sales Revenue", w: 40, p: 0.78, tag: "Revenue & Growth" },
                { t: "Reduce Average Order TAT", w: 30, p: 0.56, tag: "Operations" },
                { t: "Customer NPS", w: 30, p: 0.91, tag: "Customer" },
              ].map((g) => (
                <div key={g.t} className="mt-4">
                  <div className="flex items-center justify-between text-sm">
                    <div>
                      <div className="font-medium text-navy-900">{g.t}</div>
                      <div className="text-xs text-slate-500">
                        {g.tag} · Weight {g.w}%
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-navy-900">
                      {Math.round(g.p * 100)}%
                    </div>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full ${g.p >= 0.85 ? "bg-emerald-500" : g.p >= 0.6 ? "bg-brand-500" : "bg-amber-500"}`}
                      style={{ width: `${g.p * 100}%` }}
                    />
                  </div>
                </div>
              ))}

              <div className="mt-5 flex items-center justify-between rounded-lg bg-slate-50 p-3 text-xs">
                <span className="text-slate-500">Total weightage</span>
                <span className="font-semibold text-emerald-700">100% ✓</span>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { title: "Goal Creation & Approval", body: "Thrust Areas, four UoM types, weightage validation, manager L1 approval with inline edits and rework loop." },
            { title: "Shared Goals", body: "Push departmental KPIs to many employees. Title/target read-only; achievement syncs to all sheets." },
            { title: "Quarterly Check-ins", body: "Q1–Q4 windows for planned vs. actual updates, with structured manager check-in comments." },
            { title: "Auto Progress Scoring", body: "Built-in formulas for Min, Max, Timeline, and Zero UoM types — tracking only, no ratings." },
            { title: "Reports & Audit Trail", body: "CSV export of planned vs. actual, completion dashboard, and a full audit log of post-lock changes." },
            { title: "Analytics", body: "QoQ trends, thrust-area distribution, manager effectiveness, and completion heatmaps." },
          ].map((f) => (
            <div key={f.title} className="card p-5">
              <div className="text-base font-bold text-navy-900">{f.title}</div>
              <div className="mt-2 text-sm text-slate-600">{f.body}</div>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        Built for AtomQuest Hackathon 1.0 · Next.js · Postgres · Vercel-ready
      </footer>
    </div>
  );
}
