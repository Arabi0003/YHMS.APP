-- YHMS: Support Request Management
-- New tables only. No existing tables modified. Safe to run at any time.

begin;

create table if not exists public.support_requests (
    id uuid primary key default gen_random_uuid(),
    school_id uuid not null references public.schools(id) on delete restrict,
    reference text not null unique,
    subject text not null,
    description text not null,
    category text not null default 'general'
        check (category in ('general', 'technical', 'academic', 'financial', 'account', 'other')),
    priority text not null default 'medium'
        check (priority in ('low', 'medium', 'high', 'urgent')),
    status text not null default 'open'
        check (status in ('open', 'in_progress', 'waiting_user', 'resolved', 'closed')),
    submitted_by uuid references auth.users(id) on delete set null,
    assigned_to uuid references auth.users(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    resolved_at timestamptz,
    constraint support_subject_not_blank check (length(trim(subject)) > 0)
);

create index if not exists support_status_idx
    on public.support_requests (school_id, status);
create index if not exists support_priority_idx
    on public.support_requests (school_id, priority)
    where status not in ('resolved', 'closed');
create index if not exists support_submitted_idx
    on public.support_requests (submitted_by, created_at desc);

create table if not exists public.support_messages (
    id uuid primary key default gen_random_uuid(),
    request_id uuid not null references public.support_requests(id) on delete cascade,
    author_id uuid references auth.users(id) on delete set null,
    author_role text not null default 'user'
        check (author_role in ('user', 'admin', 'system')),
    body text not null,
    is_internal boolean not null default false,
    created_at timestamptz not null default now()
);

create index if not exists support_messages_request_idx
    on public.support_messages (request_id, created_at);

-- RLS
alter table public.support_requests enable row level security;
alter table public.support_messages enable row level security;

drop policy if exists "yhms support manage school" on public.support_requests;
create policy "yhms support manage school"
    on public.support_requests for all to authenticated
    using (public.yhms_can_manage_school(school_id))
    with check (public.yhms_can_manage_school(school_id));

drop policy if exists "yhms support view own" on public.support_requests;
create policy "yhms support view own"
    on public.support_requests for select to authenticated
    using (submitted_by = (select auth.uid()));

drop policy if exists "yhms support messages manage" on public.support_messages;
create policy "yhms support messages manage"
    on public.support_messages for all to authenticated
    using (exists (
        select 1 from public.support_requests sr
        where sr.id = support_messages.request_id
          and public.yhms_can_manage_school(sr.school_id)
    ))
    with check (exists (
        select 1 from public.support_requests sr
        where sr.id = support_messages.request_id
          and public.yhms_can_manage_school(sr.school_id)
    ));

drop policy if exists "yhms support messages own" on public.support_messages;
create policy "yhms support messages own"
    on public.support_messages for select to authenticated
    using (exists (
        select 1 from public.support_requests sr
        where sr.id = support_messages.request_id
          and sr.submitted_by = (select auth.uid())
          and support_messages.is_internal = false
    ));

-- Triggers
drop trigger if exists support_set_updated_at on public.support_requests;
create trigger support_set_updated_at
    before update on public.support_requests
    for each row execute function public.yhms_set_updated_at();

-- Grants
grant select, insert, update, delete on public.support_requests to authenticated;
grant select, insert, update, delete on public.support_messages to authenticated;

commit;