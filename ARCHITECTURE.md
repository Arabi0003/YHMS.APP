> Yalerima Technologies Limited - Yalerima Hifz Management System (YHMS) and HIFZ-MAINTENANCE

# ARCHITECTURE
- Next.js 16 App Router, React 19, TypeScript, Tailwind 4, next-intl (en/ar RTL).
- Supabase: Postgres + Auth + Realtime + RLS. Migrations in `database/NNN_*.sql` (apply in order; 021 is the latest).
- Two data paths: (1) browser client under RLS; (2) API routes with the service-role client, always behind a guard
  (`src/lib/auth/school-guard.ts` or `src/lib/supabase/require-super-admin.ts`).
- Roles in `user_roles`: super_admin, school_admin, teacher, viewer (school-scoped via `school_id`).
- HIFZ-MAINTENANCE will be a separate app/deployment with its own auth; the HMS will read signed feature/config state
  from it. No maintenance controls live in this app's admin dashboard.
- Mobile plan: harden API, add versioned `/api/v1` with bearer-token auth, Android first.

## HIFZ-MAINTENANCE (maintenance/)
Separate app and deployment, same Supabase project. Tables `maint_*` are deny-all for anon/authenticated; only the
maintenance server (service role) touches them. Identities are independent of HMS users. Integration with the HMS will go
through documented, signed APIs (planned), never shared sessions.
