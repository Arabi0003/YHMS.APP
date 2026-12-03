-- YHMS 021: Security hardening (Phase 2, Step 1)
-- Purpose : audit tables must only be written by trusted server code (service role).
-- Safety  : non-destructive. No tables, columns or rows are dropped or changed.
--           Nothing in the application writes to yhms_audit_logs today (verified by code search).
-- Rollback (manual):
--   create policy "System inserts audit logs" on public.yhms_audit_logs
--     for insert to authenticated with check (true);
--   grant insert on public.yhms_audit_logs to authenticated;

begin;

-- Any logged-in user could previously insert forged rows into yhms_audit_logs.
drop policy if exists "System inserts audit logs" on public.yhms_audit_logs;

-- Defence in depth: audit tables are append-only via service role; no client writes at all.
revoke insert, update, delete on public.yhms_audit_logs from anon, authenticated;
revoke insert, update, delete on public.audit_logs from anon, authenticated;

commit;
