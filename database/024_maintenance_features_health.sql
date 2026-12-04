-- YHMS 024: runtime feature state and health-check history for HIFZ-MAINTENANCE. Additive, non-destructive.
-- Same isolation pattern as 022: RLS enabled, no client policies; only server-side service role can access.
-- Rollback: drop table public.maint_feature_state, public.maint_health_checks (new tables only).
begin;
create table if not exists public.maint_feature_state (
  feature_id text primary key,
  enabled boolean not null,
  config jsonb not null default '{}'::jsonb,
  updated_by uuid references public.maint_staff(id) on delete set null,
  updated_at timestamptz not null default now()
);
create table if not exists public.maint_health_checks (
  id bigserial primary key,
  check_id text not null,
  status text not null check (status in ('ok','fail','not_configured')),
  latency_ms integer,
  detail text,
  checked_by uuid references public.maint_staff(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists maint_health_created_idx on public.maint_health_checks (created_at desc);
alter table public.maint_feature_state enable row level security;
alter table public.maint_health_checks enable row level security;
revoke all on public.maint_feature_state, public.maint_health_checks from anon, authenticated;
revoke all on sequence public.maint_health_checks_id_seq from anon, authenticated;
commit;
