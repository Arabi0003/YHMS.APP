# SECURITY

## Access model (as of Phase 2, Step 1)
- Every API route that uses the privileged (service-role) Supabase client MUST call a guard first:
  `requireSuperAdmin()` (platform owner only) or `requireSchoolAccess(req, opts)` (`src/lib/auth/school-guard.ts`).
- `requireSchoolAccess`: verifies the session with `auth.getUser()`, reads roles from `user_roles` by verified id,
  resolves the school (super_admin: `?schoolId=` or legacy default `YHMS-001`; others: only their assigned school(s)),
  rejects `viewer` on writes, and rejects any `schoolId` outside the caller's assignments.
- Client-supplied record ids (students, classes, teachers, targets, daily records, groups) are checked with
  `allInSchool()` before use, so one school cannot reference another school's records.
- Regression check: `npm run test:guards` fails if any handler reaches the database before a guard.
  (Baseline snapshot: 14 handlers failing; current: 0.)

## Fixed in Step 1
- 11 routes (reports, analytics/charts, risk/evaluate, classes/roster, classes/bulk-daily, hifz/progress,
  hifz/daily-records, hifz/targets, hifz/assessments, quran/ayahs, quran/resolve) were callable without login
  while using the service-role key. Now guarded; school is no longer hardcoded in them.
- `PUT hifz/targets` could rewrite `school_id`/`student_id`; those fields are now stripped and updates are school-scoped.
- `yhms_audit_logs` allowed any authenticated user to insert (forgeable). Migration `021_security_hardening.sql`
  removes that policy and revokes client write privileges on both audit tables.
- `lib/audit.ts` no longer falls back to the anon key; unknown actor role is logged as `unknown`, not `super_admin`.

## Known open items
- `murajaah/{plans,daily-records,stability}` use the caller's session under RLS only (no service key). They rely on
  policies in migration 017 (no UPDATE/DELETE policies; stability has SELECT only) and read `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  only. Migrate to the guard and verify behaviour.
- Teachers are not yet limited to their assigned classes in the Hifz routes (roadmap Steps 7-9).
- Many other routes still hardcode default school `YHMS-001` under `requireSuperAdmin` (roadmap Step 3).
- `/api/chat` rate limit is in-memory and keyed by spoofable `x-forwarded-for`.
- Several routes return raw `err.message` to clients. Input validation is minimal (`any` is widespread).
- `middleware.ts` and `src/proxy.ts` both exist; Next 16 expects `proxy.ts`. Verify with a real build before removing either.
- Three audit tables exist (`audit_logs`, `yhms_audit_logs`, `administrator_audit_logs`); consolidate.
- Never commit `.env*`. See `.env.example`. If the service key was ever exposed or the unguarded routes were publicly
  reachable, rotate `SUPABASE_SECRET_KEY` and review Supabase API logs.
