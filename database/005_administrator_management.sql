-- YHMS: Administrator Management
-- Schema foundation only. No users or demo records are created.
-- Privileged account operations must run through verified server-side routes.

begin;

create table if not exists public.administrator_profiles (
    user_id uuid primary key references auth.users(id) on delete cascade,
    display_name text,
    status text not null default 'active'
        check (status in ('active', 'suspended', 'disabled')),
    suspended_until timestamptz,
    must_change_password boolean not null default true,
    notes text,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint administrator_suspension_check
        check (status = 'suspended' or suspended_until is null)
);

create table if not exists public.administrator_permissions (
    id uuid primary key default gen_random_uuid(),
    administrator_user_id uuid not null
        references auth.users(id) on delete cascade,
    permission_key text not null,
    granted_by uuid,
    created_at timestamptz not null default now(),
    constraint administrator_permission_key_not_blank
        check (length(trim(permission_key)) > 0),
    constraint administrator_permission_unique
        unique (administrator_user_id, permission_key)
);

create table if not exists public.administrator_tasks (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    description text,
    assigned_to uuid references auth.users(id) on delete set null,
    assigned_by uuid,
    status text not null default 'pending'
        check (status in ('pending', 'in_progress', 'completed', 'cancelled')),
    due_at timestamptz,
    completed_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint administrator_task_title_not_blank
        check (length(trim(title)) > 0)
);

create table if not exists public.administrator_audit_logs (
    id uuid primary key default gen_random_uuid(),
    actor_user_id uuid,
    target_user_id uuid,
    action text not null,
    details jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    constraint administrator_audit_action_not_blank
        check (length(trim(action)) > 0)
);

create index if not exists administrator_profiles_status_idx
    on public.administrator_profiles (status);

create index if not exists administrator_permissions_user_idx
    on public.administrator_permissions (administrator_user_id);

create index if not exists administrator_tasks_assignee_status_idx
    on public.administrator_tasks (assigned_to, status);

create index if not exists administrator_tasks_due_at_idx
    on public.administrator_tasks (due_at);

create index if not exists administrator_audit_created_at_idx
    on public.administrator_audit_logs (created_at desc);

create index if not exists administrator_audit_target_idx
    on public.administrator_audit_logs (target_user_id, created_at desc);

alter table public.administrator_profiles enable row level security;
alter table public.administrator_permissions enable row level security;
alter table public.administrator_tasks enable row level security;
alter table public.administrator_audit_logs enable row level security;

drop policy if exists "YHMS super admins manage administrator profiles"
    on public.administrator_profiles;
create policy "YHMS super admins manage administrator profiles"
    on public.administrator_profiles
    for all to authenticated
    using (public.yhms_is_super_admin())
    with check (public.yhms_is_super_admin());

drop policy if exists "YHMS super admins manage administrator permissions"
    on public.administrator_permissions;
create policy "YHMS super admins manage administrator permissions"
    on public.administrator_permissions
    for all to authenticated
    using (public.yhms_is_super_admin())
    with check (public.yhms_is_super_admin());

drop policy if exists "YHMS super admins manage administrator tasks"
    on public.administrator_tasks;
create policy "YHMS super admins manage administrator tasks"
    on public.administrator_tasks
    for all to authenticated
    using (public.yhms_is_super_admin())
    with check (public.yhms_is_super_admin());

drop policy if exists "YHMS super admins read administrator audit logs"
    on public.administrator_audit_logs;
create policy "YHMS super admins read administrator audit logs"
    on public.administrator_audit_logs
    for select to authenticated
    using (public.yhms_is_super_admin());

commit;
