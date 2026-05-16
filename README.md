# AtomQuest Goal Portal

In-house goal setting & tracking portal built for AtomQuest Hackathon 1.0.

**Live demo:** https://atomquest-portalatomquest-portal.vercel.app

## Demo Credentials

All passwords: `Demo@1234`

| Role | Email |
|---|---|
| Employee | `employee@demo.com` |
| Manager (L1) | `manager@demo.com` |
| Admin / HR | `admin@demo.com` |

## What it does

End-to-end goal management across a yearly performance cycle:

- **Employees** create up to 8 goals (6 UoM types), validation enforces sum-of-weightages = 100% and min 10% per goal, submit for approval
- **Managers (L1)** review submissions, edit inline, approve or return for rework with comment
- **Admin / HR** monitors org-wide completion, unlocks goal sheets, exports CSV, audits the trail
- **Quarterly check-ins (Q1-Q4):** employees log actuals, system auto-computes scores via 4 UoM formulas (Min, Max, Timeline, Zero-based), manager logs check-in comment

## Stack

- **Next.js 16** (App Router, React Server Components, Server Actions, TypeScript)
- **Supabase** (PostgreSQL + Auth + RLS, region: Mumbai)
- **Tailwind v4 + shadcn/ui + lucide-react + Recharts** (oklch design system)
- **Vercel** (deployment, edge network, auto-redeploy from GitHub)

Total infra cost: **$0/month** at hackathon scale.

## BRD compliance

- Phase 1: Goal creation, validation (sum=100, min 10%, max 8), L1 approval workflow, lock-after-approve, shared goal support via `parent_goal_id`
- Phase 2: Quarterly check-ins, 4 UoM progress formulas, manager comment per goal per quarter
- 3 distinct roles with differentiated permissions enforced server-side
- CSV export (Planned vs Actual), real-time completion dashboard, audit trail
- All validation rules enforced in Server Actions, not in the browser - cannot be bypassed via dev tools

## Architecture

See `ARCHITECTURE.md` for the system diagram and request flow.

## Local development

```bash
git clone https://github.com/vishnuace/atomquest-portalatomquest-portal
cd atomquest-portalatomquest-portal
npm install
```

Create `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

```bash
npm run dev
```

## Cost-optimization rationale

- **Vercel free tier:** hobby plan covers the entire deployment, including edge functions, CDN, and unlimited bandwidth at hackathon scale
- **Supabase free tier:** 500MB Postgres, 50k MAU, includes auth - sufficient for ~5000 employees in this app
- **Edge runtime + React Server Components:** initial HTML rendered at edge, JS payload minimized
- **No queue, no Redis, no separate auth service:** single-vendor stack reduces operational surface