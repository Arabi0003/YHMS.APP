# CHANGELOG

## Unreleased
### Security (Phase 2 Step 1)
- Added `src/lib/auth/school-guard.ts` (authentication, role and school-scope enforcement).
- Guarded 11 previously open API routes (14 handlers) with school-ownership checks on referenced ids.
- Added migration `database/021_security_hardening.sql` (audit tables append-only via service role).
- `audit.ts`: removed anon-key fallback.
- Added `npm run test:guards` and `.env.example`.

## baseline-snapshot
- Imported Alhifzulqawiyy-Updated ZIP snapshot (no original Git history available).

### Added (Phase 2 Step 2 - HIFZ-MAINTENANCE first slice)
- `maintenance/` app: scrypt, AES-GCM, TOTP (RFC 6238), recovery codes, sessions, rate limiting, audit, login/MFA/console UI.
- `database/022_maintenance_core.sql`; `scripts/setup-dev.sh`; `maintenance/scripts/create-owner.ts`.
- Tests: `cd maintenance && npm test` (10 passing).

### Added (maintenance Stages 8-9 slice)
- Staff/role management, session management, step-up re-verification, password change, forced first-login change, new-IP alert.
- Migration `023_maintenance_security_ext.sql`; terminal `enroll-owner` and `reset-password` tools; `policy.ts` (+9 tests).
