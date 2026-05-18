# Architecture

## High-Level Overview

```
            ┌───────────────────────────────────────┐
            │           Browser (any device)        │
            │   Next.js client (Server Components)  │
            └──────────────────┬────────────────────┘
                               │ HTTPS
                               ▼
            ┌───────────────────────────────────────┐
            │            Vercel Edge / CDN          │
            │   (static + middleware + RSC stream)  │
            └──────────────────┬────────────────────┘
                               │
                               ▼
            ┌───────────────────────────────────────┐
            │      Next.js Runtime (Node + Edge)    │
            │  ┌─────────────────────────────────┐  │
            │  │ Middleware (auth + role guard)  │  │
            │  └─────────────────────────────────┘  │
            │  ┌─────────────────────────────────┐  │
            │  │ Server Components + API Routes  │  │
            │  │     (Prisma queries, Zod)       │  │
            │  └────────────────┬────────────────┘  │
            └───────────────────┼───────────────────┘
                                │ Prisma (Postgres wire)
                                ▼
            ┌───────────────────────────────────────┐
            │       Neon Serverless Postgres        │
            │   (free tier, scale-to-zero, branches)│
            └───────────────────────────────────────┘
```

## Module Map

```
            ┌───────────────────────────────────────────────────────────┐
            │                    User Roles & Areas                     │
            ├───────────────┬──────────────────┬────────────────────────┤
            │  EMPLOYEE     │  MANAGER (L1)    │       ADMIN / HR       │
            ├───────────────┼──────────────────┼────────────────────────┤
            │ Dashboard     │ Team Dashboard   │ Cycle Overview         │
            │ Goal Sheet    │ Approvals queue  │ Cycles & Windows       │
            │ Check-ins     │ Sheet Review     │ Users & Org Hierarchy  │
            │               │ Team Check-ins   │ Thrust Areas           │
            │               │ Shared Goals     │ Achievement Reports    │
            │               │                  │ Analytics              │
            │               │                  │ Audit Trail            │
            └───────────────┴──────────────────┴────────────────────────┘
```

## Data Model (Prisma)

- **User** — name, email, role (EMPLOYEE/MANAGER/ADMIN), manager FK.
- **ThrustArea** — strategic pillars (Revenue, Ops, Customer, …).
- **Cycle** — yearly cycle with phase flags (`goalSettingOpen`, `q1Open`, `q2Open`, `q3Open`, `q4Open`).
- **GoalSheet** — one per (user, cycle). Status: DRAFT → SUBMITTED → APPROVED/RETURNED → LOCKED.
- **Goal** — title, description, UoM, target, unit, weightage, status, optional `sharedParentId`.
- **Checkin** — per (goal, quarter): actualValue, status, employee + manager comments.
- **AuditLog** — actor, action, entity, entityId, JSON meta, createdAt.

## Lifecycles

```
       Goal Sheet lifecycle:
       ─────────────────────
        DRAFT  ─submit──▶  SUBMITTED  ─approve──▶  APPROVED (locked)
          ▲                    │                       │
          │                    │ return                │ admin unlock
          └─────RETURNED◀──────┘                       ▼
                                                     DRAFT
```

```
       Quarterly window (admin-controlled):
       ─────────────────────────────────────
        goalSettingOpen → 1st May
        q1Open          → July
        q2Open          → October
        q3Open          → January
        q4Open          → March/April
```

## Cost Choices

- **Single Next.js project** for UI + API → one Vercel deployment, no
  separate backend.
- **Server Components** read directly from Postgres → no GraphQL/REST
  hop for renders → fewer cold starts.
- **Neon serverless Postgres** → scales to zero between bursts → near-zero
  steady-state cost.
- **HTTP-only JWT cookies** verified at the edge in middleware → most
  unauthorised requests never hit DB.
- **Pure CSS (Tailwind)** + tree-shaken Recharts → small JS bundles.
- **CSV export** is generated streamingly inside the API route — no
  external libraries needed.
