-- YHMS 023: re-verification timestamp on sessions; richer audit fields. Additive and non-destructive.
-- Rollback: alter table ... drop column (new columns only).
begin;
alter table public.maint_sessions add column if not exists reverified_at timestamptz;
alter table public.maint_audit_events
  add column if not exists target text,
  add column if not exists outcome text check (outcome in ('success','failure','denied')),
  add column if not exists correlation_id text;
commit;
