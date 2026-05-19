# AtomQuest — Goal Setting & Tracking Portal

**🚀 Live Demo:** https://atomquest-goal-portal-eight-ivory.vercel.app/
**Demo credentials:** any account at `*@atomquest.dev` / `password123` — see [Demo Walkthrough](#demo-walkthrough)

End-to-end web portal for **AtomQuest Hackathon 1.0**: in-house goal setting,
quarterly check-ins, manager approvals, shared KPIs, exportable reports, and
audit-ready governance.

---

## Tech Stack

| Layer        | Choice                                                |
| ------------ | ----------------------------------------------------- |
| Framework    | **Next.js 15** (App Router, React Server Components)  |
| Language     | TypeScript                                            |
| Styling      | Tailwind CSS, custom design system                    |
| DB           | PostgreSQL via **Prisma**                             |
| Auth         | JWT session cookies (jose) + bcrypt                   |
| Charts       | Recharts                                              |
| Hosting      | **Vercel** (zero-config)                              |

The app is a single deployable unit — UI + API + DB access all in one
Next.js project, ideal for cost-optimised hackathon hosting.

---

## Free Database for Vercel (Recommended)

**Use Neon — the official Postgres partner of Vercel.**

| Provider          | Why it fits                                                          |
| ----------------- | -------------------------------------------------------------------- |
| **Neon (✓ pick)** | Serverless Postgres, generous free tier (0.5 GB storage, autoscale to zero), Vercel-native integration, branching for previews. Fully compatible with Prisma. |
| Supabase          | Solid alternative, 500MB free, Postgres + auth + storage             |
| Vercel Postgres   | Powered by Neon under the hood — same free quota                     |

### Connect Neon → Vercel (recommended path)

1. **Create a Neon project**: <https://console.neon.tech>
2. From the Vercel dashboard, open your project → **Storage → Connect Database → Neon**
   (Vercel will auto-inject `DATABASE_URL` into every environment.)
3. Or set it manually: copy the **pooled** connection string from Neon and
   add `DATABASE_URL` as a Vercel environment variable for *Production*,
   *Preview*, and *Development*.
4. After the first deploy, run the schema push & seed (once):

```bash
# locally, against the production DB
DATABASE_URL="postgresql://..." npx prisma db push
DATABASE_URL="postgresql://..." npm run db:seed
```

That's it — Next.js will pick up `DATABASE_URL` on Vercel automatically.

---

## Local Development

```bash
# 1. install
npm install

# 2. env
cp .env.example .env.local
# edit DATABASE_URL (Neon free tier works great)
# add a random SESSION_SECRET (e.g. openssl rand -base64 48)

# 3. db
npx prisma db push
npm run db:seed

# 4. start
npm run dev
# open http://localhost:3000
```

### Demo accounts (created by `db:seed`)

| Role     | Email                       | Password    |
| -------- | --------------------------- | ----------- |
| Admin    | admin@atomquest.dev         | password123 |
| Manager  | manager@atomquest.dev       | password123 |
| Employee | employee@atomquest.dev      | password123 |
| Employee | rahul@atomquest.dev         | password123 |
| Employee | priya@atomquest.dev         | password123 |

---

## Deploy to Vercel

1. Push to GitHub.
2. Import the repo in Vercel.
3. Add env vars in the Vercel project settings:
   - `DATABASE_URL` — Neon pooled connection string
   - `SESSION_SECRET` — a long random string
4. Vercel runs `npm run build`, which executes
   `prisma generate && next build` automatically.
5. After deploy, run `prisma db push` once (locally pointing at the Neon URL),
   then `npm run db:seed`.

### Cost notes

- Vercel Hobby tier — free; the Next.js server functions are cheap and
  cache-aware (RSC + segment caching).
- Neon free tier — autoscales to zero after inactivity, perfect for demos.
- No external services required (auth, charts, exports all in-process).

---

## What's Built (mapped to the BRD)

### Phase 1 — Goal Creation & Approval (Must-Have) ✅
- Employee goal sheet creator with Thrust Area, Title, Description, UoM
  (Numeric/%/Timeline/Zero), Target, Weightage.
- Validation: total = 100%, min 10%, max 8 goals (live + server-side).
- Manager L1 approval flow: inline edit, **Return for rework** (with note),
  **Approve & lock**.
- Shared Goals: manager pushes a KPI to many employees; title/target are
  read-only on recipients; achievement syncs from the primary owner.

### Phase 2 — Achievement Tracking & Quarterly Check-ins (Must-Have) ✅
- Quarterly actuals capture (Q1/Q2/Q3/Q4), status Not Started / On Track /
  Completed, employee comments, manager check-in comments.
- Auto-computed progress per UoM (Min, Max, Timeline, Zero) — tracking only.

### Check-in Schedule ✅
- Admin → **Cycles & Windows** opens/closes the goal-setting and quarterly
  windows. UI gates editing accordingly.

### Roles ✅
- **Employee**: Dashboard, My Goal Sheet, Quarterly Check-ins.
- **Manager (L1)**: Team Dashboard, Approvals, Team Check-ins, Shared Goals.
- **Admin / HR**: Cycle Overview, Cycles, Users, Thrust Areas, Reports,
  Analytics, Audit Trail. Admin can also unlock approved sheets.

### Reporting & Governance ✅
- **Achievement Report** — Planned vs. Actual, CSV / Excel-compatible export.
- **Completion Dashboard** — per-quarter check-in completion grid for both
  employee actuals and manager comments.
- **Audit Trail** — every state-changing action (submit, approve, return,
  unlock, shared-goal push, check-in save, manager comment) is logged with
  actor, entity, timestamp, and metadata.

### Good-to-Have ✅ (partial)
- **Analytics**: QoQ trend, department progress, thrust-area distribution,
  UoM mix, manager effectiveness (Recharts).
- (Azure AD SSO, Teams, escalation rules — left as next phase.)

---

## Architecture

```
  Browser ──HTTPS──▶  Vercel Edge ──▶  Next.js (RSC + API routes)
                                          │
                                          ├── Prisma Client
                                          ▼
                                       Neon Postgres
```

- **Server Components** read directly from Prisma — no extra API layer for
  rendering (lower cost, lower latency).
- **API routes** (`/api/*`) handle mutating actions with Zod validation and
  audit logging.
- **Session** is a signed JWT in an HTTP-only cookie; middleware enforces
  role boundaries at the edge before any handler runs.

See [`docs/architecture.md`](./docs/architecture.md) for the full diagram and
flow.

---

## Project Structure

```
src/
  app/
    page.tsx                  Landing / marketing
    login/                    Sign-in
    employee/                 Employee dashboard, goals editor, check-ins
    manager/                  Manager dashboard, approvals, sheet review, shared goals
    admin/                    Admin overview, cycles, users, thrust areas,
                              reports, analytics, audit
    api/                      All mutating endpoints (auth, sheets, manager,
                              admin)
  components/                 UI primitives (Shell, StatCard, ProgressBar, ...)
  lib/                        prisma, session, scoring, cycle, audit, utils
  middleware.ts               Auth & role guard
prisma/
  schema.prisma               Data model
  seed.ts                     Demo data
```

---

## Validation Rules (enforced both UI + API)

- `0 < goals.length ≤ 8`
- `sum(weightage) === 100`
- `weightage >= 10` per goal
- Approved/locked sheets reject any edit unless admin unlocks
- Quarterly check-ins reject saves when the quarter window is closed

---

## License

Built for the AtomQuest Hackathon 1.0.
