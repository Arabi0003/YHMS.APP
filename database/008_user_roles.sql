-- YHMS: user_roles table
-- This table may already exist if created manually.
-- IF NOT EXISTS ensures this is safe to run at any time.

begin;

create table if not exists public.user_roles (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    role text not null
        check (role in ('super_admin', 'school_admin', 'teacher', 'viewer')),
    school_id uuid references public.schools(id) on delete set null,
    created_at timestamptz not null default now(),
    constraint user_roles_unique_user_role_school
        unique (user_id, role, school_id)
);

create index if not exists user_roles_user_idx
    on public.user_roles (user_id);

create index if not exists user_roles_role_idx
    on public.user_roles (role);

alter table public.user_roles enable row level security;

drop policy if exists "YHMS super admins manage user roles"
    on public.user_roles;
create policy "YHMS super admins manage user roles"
    on public.user_roles
    for all to authenticated
    using (public.yhms_is_super_admin())
    with check (public.yhms_is_super_admin());

commit;