-- YHMS: Multi-school student management foundation
-- Review and apply through Supabase only after confirming the target project.

begin;

create table if not exists public.schools (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    code text not null unique,
    address text,
    phone text,
    email text,
    status text not null default 'active'
        check (status in ('active', 'inactive')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.school_memberships (
    id uuid primary key default gen_random_uuid(),
    school_id uuid not null references public.schools(id) on delete restrict,
    user_id uuid not null references auth.users(id) on delete cascade,
    role text not null default 'teacher'
        check (role in ('school_admin', 'teacher', 'viewer')),
    status text not null default 'active'
        check (status in ('active', 'inactive')),
    created_at timestamptz not null default now(),
    unique (school_id, user_id)
);

create table if not exists public.students (
    id uuid primary key default gen_random_uuid(),
    school_id uuid not null references public.schools(id) on delete restrict,
    admission_number text not null,
    first_name text not null,
    last_name text not null,
    other_names text,
    gender text check (gender in ('male', 'female', 'other', 'prefer_not_to_say')),
    date_of_birth date,
    class_name text,
    guardian_name text,
    guardian_phone text,
    guardian_email text,
    address text,
    photo_path text,
    status text not null default 'active'
        check (status in ('active', 'inactive', 'graduated', 'withdrawn')),
    notes text,
    created_by uuid references auth.users(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    archived_at timestamptz,
    unique (school_id, admission_number),
    check (length(trim(admission_number)) > 0),
    check (length(trim(first_name)) > 0),
    check (length(trim(last_name)) > 0)
);

create index if not exists students_school_status_idx
    on public.students (school_id, status);

create index if not exists students_school_name_idx
    on public.students (school_id, last_name, first_name);

create index if not exists students_school_created_idx
    on public.students (school_id, created_at desc);

create index if not exists memberships_user_status_idx
    on public.school_memberships (user_id, status, school_id);

-- SECURITY DEFINER helpers avoid recursive membership policies.
-- These functions only answer permission questions; they do not grant roles.
create or replace function public.yhms_is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
    select exists (
        select 1
        from public.user_roles ur
        where ur.user_id = (select auth.uid())
          and ur.role = 'super_admin'
    );
$function$;

create or replace function public.yhms_can_manage_school(target_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
    select
        public.yhms_is_super_admin()
        or exists (
            select 1
            from public.school_memberships sm
            where sm.school_id = target_school_id
              and sm.user_id = (select auth.uid())
              and sm.status = 'active'
              and sm.role = 'school_admin'
        );
$function$;

create or replace function public.yhms_is_school_member(target_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
    select
        public.yhms_is_super_admin()
        or exists (
            select 1
            from public.school_memberships sm
            where sm.school_id = target_school_id
              and sm.user_id = (select auth.uid())
              and sm.status = 'active'
        );
$function$;

revoke all on function public.yhms_is_super_admin() from public;
revoke all on function public.yhms_can_manage_school(uuid) from public;
revoke all on function public.yhms_is_school_member(uuid) from public;

grant execute on function public.yhms_is_super_admin() to authenticated;
grant execute on function public.yhms_can_manage_school(uuid) to authenticated;
grant execute on function public.yhms_is_school_member(uuid) to authenticated;

alter table public.schools enable row level security;
alter table public.school_memberships enable row level security;
alter table public.students enable row level security;

drop policy if exists "yhms schools read access" on public.schools;
create policy "yhms schools read access"
on public.schools for select to authenticated
using (
    public.yhms_is_super_admin()
    or public.yhms_is_school_member(id)
);

drop policy if exists "yhms schools create super admin" on public.schools;
create policy "yhms schools create super admin"
on public.schools for insert to authenticated
with check (public.yhms_is_super_admin());

drop policy if exists "yhms schools update managers" on public.schools;
create policy "yhms schools update managers"
on public.schools for update to authenticated
using (public.yhms_can_manage_school(id))
with check (public.yhms_can_manage_school(id));

drop policy if exists "yhms memberships read access" on public.school_memberships;
create policy "yhms memberships read access"
on public.school_memberships for select to authenticated
using (
    user_id = (select auth.uid())
    or public.yhms_can_manage_school(school_id)
);

drop policy if exists "yhms memberships create super admin" on public.school_memberships;
create policy "yhms memberships create super admin"
on public.school_memberships for insert to authenticated
with check (public.yhms_is_super_admin());

drop policy if exists "yhms memberships update super admin" on public.school_memberships;
create policy "yhms memberships update super admin"
on public.school_memberships for update to authenticated
using (public.yhms_is_super_admin())
with check (public.yhms_is_super_admin());

drop policy if exists "yhms memberships delete super admin" on public.school_memberships;
create policy "yhms memberships delete super admin"
on public.school_memberships for delete to authenticated
using (public.yhms_is_super_admin());

drop policy if exists "yhms students read school access" on public.students;
create policy "yhms students read school access"
on public.students for select to authenticated
using (public.yhms_is_school_member(school_id));

drop policy if exists "yhms students insert managers" on public.students;
create policy "yhms students insert managers"
on public.students for insert to authenticated
with check (
    public.yhms_can_manage_school(school_id)
    and (created_by is null or created_by = (select auth.uid()))
);

drop policy if exists "yhms students update managers" on public.students;
create policy "yhms students update managers"
on public.students for update to authenticated
using (public.yhms_can_manage_school(school_id))
with check (public.yhms_can_manage_school(school_id));

drop policy if exists "yhms students delete managers" on public.students;
create policy "yhms students delete managers"
on public.students for delete to authenticated
using (public.yhms_can_manage_school(school_id));

grant select, insert, update on public.schools to authenticated;
grant select, insert, update, delete on public.school_memberships to authenticated;
grant select, insert, update, delete on public.students to authenticated;

commit;
