# Applying migrations 021 to 026 (owner approval required)

None of these have been applied to production. Apply in this order in **Supabase Dashboard > SQL Editor** (one file per run):

1. `021_security_hardening.sql`: HMS audit-table hardening
2. `022_maintenance_core.sql`: maintenance staff, sessions, audit
3. `023_maintenance_security_ext.sql`
4. `024_maintenance_features_health.sql`
5. `025_maintenance_operations.sql`: releases, deployments, incidents, tasks, windows, backups, app policy, settings
6. `026_maintenance_governance.sql`: announcements, change requests, access reviews, runbooks, known issues

Before you start: take a Supabase backup (Database > Backups) and record it in HIFZ-MAINTENANCE > Backups.
Each file is additive (new tables only, or hardening of existing audit tables), is wrapped in a transaction, and has a
rollback note at the top. If a run reports an error, stop and send it; the transaction leaves nothing half-applied.
After 022 to 026: create the owner with `npm run create-owner` then `npm run enroll-owner` in `maintenance/`.
