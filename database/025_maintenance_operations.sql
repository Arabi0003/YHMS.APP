-- YHMS 025: HIFZ-MAINTENANCE operations: releases, deployments, app version policy, incidents, tasks,
-- maintenance windows, backup records, settings. Additive and non-destructive. Same isolation as 022:
-- RLS enabled with NO client policies; only the maintenance server (service role) reads/writes.
-- Rollback: drop table public.maint_releases, maint_deployments, maint_app_policies, maint_incidents, maint_tasks,
--           maint_windows, maint_backups, maint_settings cascade;   (new tables only)
begin;

create table if not exists public.maint_releases (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('hms_web','maintenance_web','android','ios')),
  version text not null check (version ~ '^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$'),
  channel text not null default 'stable' check (channel in ('stable','beta')),
  title text not null,
  notes text,
  status text not null default 'draft' check (status in ('draft','pending_approval','approved','rejected','released','rolled_back')),
  approved_by uuid references public.maint_staff(id) on delete set null,
  approved_at timestamptz,
  released_at timestamptz,
  rolled_back_at timestamptz,
  rollback_reason text,
  created_by uuid references public.maint_staff(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (platform, version)
);

create table if not exists public.maint_deployments (
  id uuid primary key default gen_random_uuid(),
  environment text not null check (environment in ('staging','production')),
  release_id uuid not null references public.maint_releases(id) on delete restrict,
  status text not null default 'started' check (status in ('started','succeeded','failed','rolled_back')),
  notes text,
  completed_at timestamptz,
  created_by uuid references public.maint_staff(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.maint_app_policies (
  platform text primary key check (platform in ('android','ios')),
  latest_version text not null check (latest_version ~ '^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$'),
  min_supported_version text not null check (min_supported_version ~ '^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$'),
  update_url text,
  message text,
  updated_by uuid references public.maint_staff(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.maint_incidents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  severity text not null check (severity in ('low','medium','high','critical')),
  status text not null default 'open' check (status in ('open','investigating','resolved')),
  resolution text,
  resolved_at timestamptz,
  created_by uuid references public.maint_staff(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.maint_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  due_date date,
  assignee uuid references public.maint_staff(id) on delete set null,
  status text not null default 'todo' check (status in ('todo','doing','done','cancelled')),
  completed_at timestamptz,
  created_by uuid references public.maint_staff(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.maint_windows (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  notes text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','completed','cancelled')),
  created_by uuid references public.maint_staff(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table if not exists public.maint_backups (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('supabase_automatic','manual_dump','other')),
  taken_at timestamptz not null,
  location text,
  size_mb numeric check (size_mb is null or size_mb >= 0),
  notes text,
  status text not null default 'recorded' check (status in ('recorded','verified','failed_verification')),
  verified_by uuid references public.maint_staff(id) on delete set null,
  verified_at timestamptz,
  created_by uuid references public.maint_staff(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.maint_settings (
  key text primary key,
  value text not null,
  updated_by uuid references public.maint_staff(id) on delete set null,
  updated_at timestamptz not null default now()
);

create index if not exists maint_releases_idx on public.maint_releases (platform, created_at desc);
create index if not exists maint_incidents_idx on public.maint_incidents (status, created_at desc);
create index if not exists maint_tasks_idx on public.maint_tasks (status, due_date);
create index if not exists maint_windows_idx on public.maint_windows (starts_at);
create index if not exists maint_backups_idx on public.maint_backups (taken_at desc);

alter table public.maint_releases enable row level security;
alter table public.maint_deployments enable row level security;
alter table public.maint_app_policies enable row level security;
alter table public.maint_incidents enable row level security;
alter table public.maint_tasks enable row level security;
alter table public.maint_windows enable row level security;
alter table public.maint_backups enable row level security;
alter table public.maint_settings enable row level security;
revoke all on public.maint_releases, public.maint_deployments, public.maint_app_policies, public.maint_incidents,
  public.maint_tasks, public.maint_windows, public.maint_backups, public.maint_settings from anon, authenticated;
commit;
