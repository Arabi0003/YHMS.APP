> Yalerima Technologies Limited - Yalerima Hifz Management System (YHMS) and HIFZ-MAINTENANCE

# DEVELOPMENT ROADMAP (authorised order; dependencies may pull items forward)
1. Secure and stabilise auth and API  ← IN PROGRESS (guard + 11 routes done; see SECURITY.md open items; build unverified)
2. Super Administrator dashboard
3. School creation and profile (also removes hardcoded `YHMS-001`)
4. Campus management (new `campuses` table, migration-based)
5. Subscriptions and enforcement (plans, entitlements, expiry/grace, access gating in the guard)
6. School administrator management
7. Teacher and student management
8. Classes and academic management
9. Attendance (student, teacher, class, campus; corrections with authorisation)
10. Hifz and revision tracking
11. Student risk management
12. Reports (student, class, campus, school; PDF/Excel)
13. Remaining modules
14. Frontend consistency and responsiveness
15. Full web test pass
16. Android (then iOS) builds; HIFZ-MAINTENANCE integration points

## Status (2026-12-03)
- Step 1 security: code done, build/staging **unverified**.
- HIFZ-MAINTENANCE: auth core + MFA + overview done (**untested end to end**). Next: owner role management, session
  management, step-up auth, feature registry (real, consumed by HMS), release/version records, HMS health endpoint.
- Super Admin / school / campus / subscription modules: not started.

## Findings 2026-12-04 (placeholder audit)
- `src/components/admin/AdminDashboard.tsx`: hardcoded stats (1,248 / 64 / 986 / 18), `demoActivity`, "DEMO DATA" banner, and a generic module page ("ready for its next step"). `LiveDashboardOverview.tsx` shows real figures; confirm which one each route renders and remove the demo path when its module is built.
- No Firebase config in repo; no storage buckets or upload code in migrations.
