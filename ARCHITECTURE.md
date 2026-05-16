# Architecture

```mermaid
graph TB
    Browser["Browser<br/>(Employee / Manager / Admin)"]

    subgraph Vercel["Vercel Edge Network"]
        Pages["Next.js 16 App<br/>React Server Components"]
        Actions["Server Actions<br/>(create / approve / checkin)"]
        Middleware["Middleware<br/>Session refresh + route guard"]
        ApiExport["/api/export<br/>CSV download (admin-only)"]
    end

    subgraph Supabase["Supabase - Mumbai"]
        Auth["Auth<br/>(JWT in HTTP-only cookies)"]
        DB[("PostgreSQL<br/>RLS enabled")]
        Tables["Schema:<br/>profiles . cycles . thrust_areas<br/>goals . achievements<br/>check_ins . audit_log"]
    end

    Browser -->|HTTPS| Pages
    Browser -.->|Form submit| Actions
    Pages --> Middleware
    Middleware -->|Verify session| Auth
    Actions -->|Authenticated query| DB
    Pages -->|Authenticated query| DB
    ApiExport --> DB
    Auth --> DB
    DB --- Tables
```

## Request flow

1. Browser hits any `/dashboard/*` route.
2. **Middleware** intercepts every request, calls `supabase.auth.getUser()` to refresh the session cookie. If no user, redirect to `/login`.
3. The page (Server Component) queries Supabase server-side using the user's session.
4. User actions (create goal, approve, save check-in, etc.) submit form data to **Server Actions**, which validate server-side, write to Postgres, log to `audit_log`, and `revalidatePath()` the affected route.
5. Admin CSV export hits the `/api/export` Route Handler, which checks role server-side before generating CSV.

## Why this stack scores on cost-optimization

- **Server-side validation:** the 100% weightage / 10% min / 8 max / lock-on-approve rules run in Server Actions. Cannot be bypassed via browser dev tools.
- **Single language end-to-end:** TypeScript for server and client logic.
- **Zero ops:** push to GitHub, Vercel rebuilds and redeploys automatically. No CI/CD wiring, no servers to patch.
- **Free tiers:** Vercel (hobby) + Supabase (free) + Resend (free, unused) = $0/month at hackathon scale. Linear scale to $20/month for thousands of users.
- **Edge runtime:** initial render happens at the edge node closest to the user. Cookie-based auth means no round trip to a separate auth service.

## Data model highlights

- `profiles.manager_id -> profiles.id` (self-referencing FK) establishes the reporting hierarchy.
- `goals.parent_goal_id` supports the BRD's shared-goal pattern (a departmental KPI fanned out to multiple employees, where recipients can only adjust weightage).
- `achievements` and `check_ins` are keyed by `(goal_id, quarter)` for upsert-friendly quarterly tracking.
- `audit_log.before_data` and `after_data` are JSONB for flexible change tracking across entity types.
- RLS is enabled on every table with a permissive `authenticated` policy; per-user authorization is enforced in Server Actions (e.g., manager can only approve their direct reports).