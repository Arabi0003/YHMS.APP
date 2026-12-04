> Yalerima Technologies Limited - Yalerima Hifz Management System (YHMS) and HIFZ-MAINTENANCE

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


## HIFZ-MAINTENANCE (maintenance/) - Step 2, first slice
Separate Next.js app (port 3100), own identities (`maint_staff`, NOT `auth.users`/`user_roles`), own sessions and cookie (`hm_session`).
| Item | Status |
|---|---|
| scrypt password hashing (N=32768), password policy (>=12, mixed) | implemented, **unit-tested** |
| TOTP RFC 6238 (SHA-1/6/30s, +/-1 drift), otpauth URI, recovery codes (hashed, single-use) | implemented, **unit-tested against RFC vectors** |
| AES-256-GCM encryption of TOTP secrets at rest (`MAINT_ENC_KEY`) | implemented, **unit-tested** |
| Login, MFA enrol/verify, recovery-code login, logout, replay protection, rate limiting (5/id, 20/IP per 15 min), audit events, 30 min idle / 12 h absolute sessions | implemented, **NOT yet run** (needs deps + database) |
| Migration `022_maintenance_core.sql` (deny-all RLS, append-only audit trigger) | written, **NOT applied anywhere** |
| Pages: login, MFA, console overview (real DB data; staff table owner-only) | implemented, **NOT yet rendered/built** |
| Roles owner/developer/maintenance_admin/auditor enforced server-side via `requireStaff(roles)`; no HMS role grants access | implemented, not run |
Not built yet: role assignment/revocation UI, password change/recovery, step-up re-verification for sensitive operations,
session list/revocation UI, suspicious-login alerts and email (needs SMTP credentials supplied by the owner), feature
catalogue, deployment/release management, HMS health/feature integration. Rate limiting depends on `x-forwarded-for`
being set by a trusted proxy (Vercel does). Never log OTPs, passwords, recovery codes or secrets.


### Maintenance update (Stages 5-9 slice, 2026-12-04)
| Item | Status |
|---|---|
| Staff/role rules (owner-only management, no self-action, last-owner protection, revoked is final), session-revoke rule, 5-min re-verify window, device label | pure functions in `maintenance/src/lib/policy.ts`, **9 unit tests passing** |
| API: staff create/set-role/suspend/reactivate/revoke/reset-MFA; session list/revoke/revoke-all; re-verify; password change (revokes other sessions); forced password change; new-IP login alert | written, enforce policy server-side, **NOT run** (needs deps + DB + migration 023) |
| Pages: staff & roles, sessions, my account, shared shell with role-aware nav | written, **NOT rendered/built** |
| Terminal tools: `npm run enroll-owner` (QR in terminal + manual key, TOTP confirm, recovery codes shown once), `npm run reset-password -- <email>` (break-glass) | written, **NOT run** |
| Email-based password recovery, suspicious-login email alerts | **Blocked: needs SMTP credentials** |
Break-glass MFA reset for a locked-out sole owner: service-key holder deletes that owner's MFA via SQL after review; document the audit entry.

### Open (2026-12-04)
- New HMS behaviours need staging verification: maintenance mode returns 503 to non-super-admin roles; inactive schools return 403.
- Nothing from maintenance/ has been built or run end to end. Firebase: not created, not deployed (see apphosting.yaml; needs login and billing approval).
