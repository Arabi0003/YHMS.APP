-- YHMS 026: HIFZ-MAINTENANCE governance modules: announcements, change requests, access reviews, runbooks, known issues.
-- Additive. Same isolation as 022/025: RLS enabled, NO client policies (maintenance server / service role only).
-- Rollback: drop table public.maint_announcements, maint_changes, maint_access_reviews, maint_runbooks, maint_issues cascade;
begin;
create table if not exists public.maint_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text,
  audience text not null default 'everyone' check (audience in ('everyone','school_admins','teachers','staff')),
  severity text not null default 'info' check (severity in ('info','warning','critical')),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  published_at timestamptz,
  created_by uuid references public.maint_staff(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists public.maint_changes (
  id uuid primary key default gen_random_uuid(),
  title text not null, description text, rollback_plan text,
  risk text not null check (risk in ('low','medium','high')),
  status text not null default 'draft' check (status in ('draft','submitted','approved','rejected','implemented','cancelled')),
  approved_by uuid references public.maint_staff(id) on delete set null, approved_at timestamptz,
  implemented_at timestamptz,
  created_by uuid references public.maint_staff(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists public.maint_access_reviews (
  id uuid primary key default gen_random_uuid(),
  title text not null, scope text, findings text,
  status text not null default 'open' check (status in ('open','completed','cancelled')),
  completed_at timestamptz, reviewer uuid references public.maint_staff(id) on delete set null,
  created_by uuid references public.maint_staff(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists public.maint_runbooks (
  id uuid primary key default gen_random_uuid(),
  title text not null, category text not null check (category in ('incident','backup','release','security','database','other')),
  steps text not null,
  status text not null default 'draft' check (status in ('draft','active','retired')),
  created_by uuid references public.maint_staff(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists public.maint_issues (
  id uuid primary key default gen_random_uuid(),
  title text not null, description text, workaround text,
  severity text not null check (severity in ('low','medium','high','critical')),
  status text not null default 'open' check (status in ('open','workaround','fixed','wont_fix')),
  fixed_at timestamptz,
  created_by uuid references public.maint_staff(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists maint_announcements_idx on public.maint_announcements (status, published_at desc);
create index if not exists maint_changes_idx on public.maint_changes (status, created_at desc);
create index if not exists maint_issues_idx on public.maint_issues (status, severity);
alter table public.maint_announcements enable row level security;
alter table public.maint_changes enable row level security;
alter table public.maint_access_reviews enable row level security;
alter table public.maint_runbooks enable row level security;
alter table public.maint_issues enable row level security;
revoke all on public.maint_announcements, public.maint_changes, public.maint_access_reviews, public.maint_runbooks, public.maint_issues from anon, authenticated;
commit;
