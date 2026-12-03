-- YHMS 022: HIFZ-MAINTENANCE identity and security core.
-- Separate identities from the HMS: these staff are NOT rows in auth.users / user_roles.
-- Same Supabase project (no second database), isolated by naming + deny-all RLS:
-- no policies exist for anon/authenticated, so only the maintenance server (service role) can read/write.
-- Non-destructive; only creates new objects. Rollback: drop table public.maint_* cascade (new tables only).

begin;

create table if not exists public.maint_staff (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  email text not null,
  display_name text not null,
  role text not null check (role in ('owner','developer','maintenance_admin','auditor')),
  password_hash text not null,
  must_change_password boolean not null default false,
  totp_secret_enc text,                 -- AES-256-GCM ciphertext; null until enrolled
  totp_pending_secret_enc text,         -- during enrolment only
  totp_enabled boolean not null default false,
  last_totp_step bigint,                -- replay protection
  status text not null default 'active' check (status in ('active','suspended','revoked')),
  created_by uuid references public.maint_staff(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_login_at timestamptz
);
create unique index if not exists maint_staff_email_uq on public.maint_staff (lower(email));
create unique index if not exists maint_staff_username_uq on public.maint_staff (lower(username));

create table if not exists public.maint_sessions (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.maint_staff(id) on delete cascade,
  token_hash text not null unique,      -- SHA-256 of the cookie token; raw token is never stored
  mfa_verified boolean not null default false,
  ip text,
  user_agent text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);
create index if not exists maint_sessions_staff_idx on public.maint_sessions (staff_id, revoked_at);

create table if not exists public.maint_recovery_codes (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.maint_staff(id) on delete cascade,
  code_hash text not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists maint_recovery_staff_idx on public.maint_recovery_codes (staff_id, used_at);

create table if not exists public.maint_login_attempts (
  id bigserial primary key,
  identifier text not null,             -- lower-cased username/email as typed
  ip text,
  kind text not null check (kind in ('password','totp','recovery')),
  success boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists maint_attempts_ident_idx on public.maint_login_attempts (identifier, created_at desc);
create index if not exists maint_attempts_ip_idx on public.maint_login_attempts (ip, created_at desc);

create table if not exists public.maint_audit_events (
  id bigserial primary key,
  staff_id uuid references public.maint_staff(id) on delete set null,
  event text not null,                  -- e.g. login.success, login.failed, mfa.enrolled, session.revoked
  severity text not null default 'info' check (severity in ('info','warning','critical')),
  ip text,
  details jsonb not null default '{}'::jsonb,   -- must never contain passwords, OTPs, recovery codes or secrets
  created_at timestamptz not null default now()
);
create index if not exists maint_audit_created_idx on public.maint_audit_events (created_at desc);

-- Audit events are append-only.
create or replace function public.maint_audit_immutable() returns trigger
language plpgsql as $$ begin raise exception 'maint_audit_events is append-only'; end $$;
drop trigger if exists maint_audit_no_update on public.maint_audit_events;
create trigger maint_audit_no_update before update or delete on public.maint_audit_events
  for each row execute function public.maint_audit_immutable();

-- Deny-all for client roles.
alter table public.maint_staff enable row level security;
alter table public.maint_sessions enable row level security;
alter table public.maint_recovery_codes enable row level security;
alter table public.maint_login_attempts enable row level security;
alter table public.maint_audit_events enable row level security;
revoke all on public.maint_staff, public.maint_sessions, public.maint_recovery_codes,
  public.maint_login_attempts, public.maint_audit_events from anon, authenticated;
revoke all on sequence public.maint_login_attempts_id_seq, public.maint_audit_events_id_seq from anon, authenticated;

commit;
