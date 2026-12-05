## Unreleased: governance, audit export, HMS accounts (migration 026)
- Maintenance: announcements, change requests, access reviews, runbooks and known issues (declarative modules, server-enforced workflows).
- Audit export to CSV (owner/auditor, step-up, formula-injection safe, 5000-row cap); read-only HMS account directory.
- Registry: 118 entries, 80 implemented (counted from code, enforced by a test), 2 switchable.
- 40 maintenance tests pass. Migrations 021 to 026 still NOT applied; see database/APPLY_ORDER.md.

> Yalerima Technologies Limited - Yalerima Hifz Management System (YHMS) and HIFZ-MAINTENANCE

# CHANGELOG

## Unreleased: HIFZ-MAINTENANCE operations module

Added (maintenance app, migration `database/025_maintenance_operations.sql`, NOT applied anywhere):
- Releases (draft, approval by owner, release, rollback with reason), deployments (production needs an approved release),
  incidents, maintenance tasks, maintenance windows, backup records with verification, app version policy for Android/iOS,
  editable settings, ops summary and backup/incident banners on the overview.
- Public read-only endpoints `/api/public/app-version` and `/api/public/status` (only these are cacheable; all else `no-store`).
- Feature registry: 94 entries, 54 implemented, 2 switchable.

Verification status: 38 unit tests pass (workflow rules, validation, settings, backup alert, version decision, catalogue).
Not yet verified: `next build`, typecheck, lint, routes/pages at runtime, migration 025 against a database.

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

### Maintenance: brand, registry, health, HMS controls (2026-12-04)
- Brand: Electric Blue / Electric Green / White design system, official logo, company attribution "Yalerima Technologies Limited".
- New pages: HMS management, Qur'an integrity, System health, Features, Security and audit.
- Feature registry: 72 documented entries; only 2 are switchable because only 2 are read by running code
  (`hms.chatbot.enabled` in /api/chat, `hms.maintenance_mode` in school-guard). School activation is enforced by school-guard.
- Migration 024 (feature state, health history). HMS: `src/lib/features.ts`; school-guard refuses inactive schools and honours maintenance mode.
- Tests: 28 passing (`cd maintenance && npm test`). Not run: build, typecheck, lint, login/MFA end to end.
