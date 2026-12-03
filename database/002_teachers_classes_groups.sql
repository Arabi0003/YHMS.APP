begin;

create extension if not exists pgcrypto;

-- Teacher directory. A teacher record is separate from an authentication account.
create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  staff_number text not null,
  first_name text not null,
  last_name text not null,
  other_names text,
  email text,
  phone text,
  gender text check (gender is null or gender in ('male','female','other','prefer_not_to_say')),
  date_of_birth date,
  joining_date date,
  qualification text,
  specialization text,
  address text,
  notes text,
  status text not null default 'active'
    check (status in ('active','inactive')),
  user_id uuid,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (school_id, staff_number)
);

-- Classes belong to a school.
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  name text not null,
  code text,
  description text,
  status text not null default 'active'
    check (status in ('active','inactive')),
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (school_id, name),
  unique (school_id, code)
);

-- Groups can be used for Hifz circles or other learning groups.
create table if not exists public.school_groups (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  class_id uuid references public.classes(id) on delete restrict,
  name text not null,
  code text,
  description text,
  status text not null default 'active'
    check (status in ('active','inactive')),
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (school_id, name),
  unique (school_id, code)
);

-- A teacher can be assigned to more than one class.
create table if not exists public.teacher_class_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  teacher_id uuid not null references public.teachers(id) on delete restrict,
  class_id uuid not null references public.classes(id) on delete restrict,
  assignment_role text not null default 'teacher',
  status text not null default 'active'
    check (status in ('active','inactive')),
  assigned_by uuid,
  assigned_at timestamptz not null default now(),
  ended_at timestamptz,
  unique (teacher_id, class_id),
  constraint teacher_class_school_consistency
    check (school_id is not null)
);

-- A teacher can also be assigned directly to a learning group.
create table if not exists public.teacher_group_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  teacher_id uuid not null references public.teachers(id) on delete restrict,
  group_id uuid not null references public.school_groups(id) on delete restrict,
  assignment_role text not null default 'teacher',
  status text not null default 'active'
    check (status in ('active','inactive')),
  assigned_by uuid,
  assigned_at timestamptz not null default now(),
  ended_at timestamptz,
  unique (teacher_id, group_id),
  constraint teacher_group_school_consistency
    check (school_id is not null)
);

create index if not exists teachers_school_status_idx
  on public.teachers (school_id, status) where archived_at is null;
create index if not exists classes_school_status_idx
  on public.classes (school_id, status) where archived_at is null;
create index if not exists school_groups_school_status_idx
  on public.school_groups (school_id, status) where archived_at is null;
create index if not exists teacher_class_teacher_idx
  on public.teacher_class_assignments (school_id, teacher_id);
create index if not exists teacher_group_teacher_idx
  on public.teacher_group_assignments (school_id, teacher_id);

-- Verify related records belong to the same school.
create or replace function public.yhms_validate_teacher_class_assignment()
returns trigger
language plpgsql
set search_path = public
as $function$
begin
  if not exists (
    select 1 from public.teachers t
    join public.classes c on c.id = new.class_id
    where t.id = new.teacher_id
      and t.school_id = new.school_id
      and c.school_id = new.school_id
      and t.archived_at is null
      and c.archived_at is null
  ) then
    raise exception 'Teacher and class must belong to the same school and be active records';
  end if;
  return new;
end;
$function$;

create or replace function public.yhms_validate_teacher_group_assignment()
returns trigger
language plpgsql
set search_path = public
as $function$
begin
  if not exists (
    select 1 from public.teachers t
    join public.school_groups g on g.id = new.group_id
    where t.id = new.teacher_id
      and t.school_id = new.school_id
      and g.school_id = new.school_id
      and t.archived_at is null
      and g.archived_at is null
  ) then
    raise exception 'Teacher and group must belong to the same school and be active records';
  end if;
  return new;
end;
$function$;

drop trigger if exists validate_teacher_class_assignment
  on public.teacher_class_assignments;
create trigger validate_teacher_class_assignment
before insert or update on public.teacher_class_assignments
for each row execute function public.yhms_validate_teacher_class_assignment();

drop trigger if exists validate_teacher_group_assignment
  on public.teacher_group_assignments;
create trigger validate_teacher_group_assignment
before insert or update on public.teacher_group_assignments
for each row execute function public.yhms_validate_teacher_group_assignment();

-- Updated timestamps.
create or replace function public.yhms_set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $function$
begin
  new.updated_at = now();
  return new;
end;
$function$;

drop trigger if exists teachers_set_updated_at on public.teachers;
create trigger teachers_set_updated_at before update on public.teachers
for each row execute function public.yhms_set_updated_at();

drop trigger if exists classes_set_updated_at on public.classes;
create trigger classes_set_updated_at before update on public.classes
for each row execute function public.yhms_set_updated_at();

drop trigger if exists school_groups_set_updated_at on public.school_groups;
create trigger school_groups_set_updated_at before update on public.school_groups
for each row execute function public.yhms_set_updated_at();

-- Enable RLS on every new table.
alter table public.teachers enable row level security;
alter table public.classes enable row level security;
alter table public.school_groups enable row level security;
alter table public.teacher_class_assignments enable row level security;
alter table public.teacher_group_assignments enable row level security;

-- Policies reuse the existing school-management helper.
drop policy if exists teachers_select_school on public.teachers;
create policy teachers_select_school on public.teachers
for select to authenticated
using (public.yhms_can_manage_school(school_id));

drop policy if exists teachers_insert_school on public.teachers;
create policy teachers_insert_school on public.teachers
for insert to authenticated
with check (public.yhms_can_manage_school(school_id));

drop policy if exists teachers_update_school on public.teachers;
create policy teachers_update_school on public.teachers
for update to authenticated
using (public.yhms_can_manage_school(school_id))
with check (public.yhms_can_manage_school(school_id));

drop policy if exists teachers_delete_school on public.teachers;
create policy teachers_delete_school on public.teachers
for delete to authenticated
using (public.yhms_can_manage_school(school_id));

drop policy if exists classes_manage_school on public.classes;
create policy classes_manage_school on public.classes
for all to authenticated
using (public.yhms_can_manage_school(school_id))
with check (public.yhms_can_manage_school(school_id));

drop policy if exists school_groups_manage_school on public.school_groups;
create policy school_groups_manage_school on public.school_groups
for all to authenticated
using (public.yhms_can_manage_school(school_id))
with check (public.yhms_can_manage_school(school_id));

drop policy if exists teacher_class_assignments_manage_school on public.teacher_class_assignments;
create policy teacher_class_assignments_manage_school on public.teacher_class_assignments
for all to authenticated
using (public.yhms_can_manage_school(school_id))
with check (public.yhms_can_manage_school(school_id));

drop policy if exists teacher_group_assignments_manage_school on public.teacher_group_assignments;
create policy teacher_group_assignments_manage_school on public.teacher_group_assignments
for all to authenticated
using (public.yhms_can_manage_school(school_id))
with check (public.yhms_can_manage_school(school_id));

commit;
