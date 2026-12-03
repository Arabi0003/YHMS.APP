begin;

create table if not exists public.parents (
    id uuid primary key default gen_random_uuid(),
    school_id uuid not null references public.schools(id) on delete restrict,
    parent_number text not null,
    first_name text not null,
    last_name text not null,
    other_names text,
    email text,
    phone text not null,
    alternate_phone text,
    occupation text,
    address text,
    relationship_notes text,
    user_id uuid references auth.users(id) on delete set null,
    status text not null default 'active'
        check (status in ('active', 'inactive')),
    created_by uuid references auth.users(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    archived_at timestamptz,
    unique (school_id, parent_number),
    check (length(trim(parent_number)) > 0),
    check (length(trim(first_name)) > 0),
    check (length(trim(last_name)) > 0),
    check (length(trim(phone)) > 0)
);

create table if not exists public.parent_student_links (
    id uuid primary key default gen_random_uuid(),
    school_id uuid not null references public.schools(id) on delete restrict,
    parent_id uuid not null references public.parents(id) on delete restrict,
    student_id uuid not null references public.students(id) on delete restrict,
    relationship text not null default 'guardian'
        check (relationship in (
            'father', 'mother', 'guardian', 'grandparent', 'other'
        )),
    is_primary boolean not null default false,
    can_view_academic_progress boolean not null default true,
    can_view_attendance boolean not null default true,
    can_view_finances boolean not null default false,
    status text not null default 'active'
        check (status in ('active', 'inactive')),
    created_at timestamptz not null default now(),
    created_by uuid references auth.users(id) on delete set null,
    unique (parent_id, student_id),
    constraint parent_student_link_school_consistency
        check (school_id is not null)
);

create index if not exists parents_school_status_idx
    on public.parents (school_id, status)
    where archived_at is null;

create index if not exists parents_school_name_idx
    on public.parents (school_id, last_name, first_name);

create index if not exists parents_user_id_idx
    on public.parents (user_id)
    where user_id is not null;

create index if not exists parent_student_links_parent_idx
    on public.parent_student_links (parent_id, status);

create index if not exists parent_student_links_student_idx
    on public.parent_student_links (student_id, status);

create or replace function public.yhms_validate_parent_student_link()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
    if not exists (
        select 1
        from public.parents p
        join public.students s
          on s.id = new.student_id
        where p.id = new.parent_id
          and p.school_id = new.school_id
          and s.school_id = new.school_id
          and p.archived_at is null
    ) then
        raise exception
            'Parent and student must belong to the same school';
    end if;

    return new;
end;
$function$;

drop trigger if exists validate_parent_student_link
    on public.parent_student_links;

create trigger validate_parent_student_link
before insert or update on public.parent_student_links
for each row execute function public.yhms_validate_parent_student_link();

drop trigger if exists parents_set_updated_at on public.parents;

create trigger parents_set_updated_at
before update on public.parents
for each row execute function public.yhms_set_updated_at();

alter table public.parents enable row level security;
alter table public.parent_student_links enable row level security;

drop policy if exists parents_select_school_managers
    on public.parents;
create policy parents_select_school_managers
on public.parents for select to authenticated
using (
    public.yhms_can_manage_school(school_id)
    or (
        user_id = (select auth.uid())
        and status = 'active'
        and archived_at is null
    )
);

drop policy if exists parents_insert_school_managers
    on public.parents;
create policy parents_insert_school_managers
on public.parents for insert to authenticated
with check (
    public.yhms_can_manage_school(school_id)
    and (created_by is null or created_by = (select auth.uid()))
);

drop policy if exists parents_update_school_managers
    on public.parents;
create policy parents_update_school_managers
on public.parents for update to authenticated
using (public.yhms_can_manage_school(school_id))
with check (public.yhms_can_manage_school(school_id));

drop policy if exists parents_delete_school_managers
    on public.parents;
create policy parents_delete_school_managers
on public.parents for delete to authenticated
using (public.yhms_can_manage_school(school_id));

drop policy if exists parent_links_select_authorized
    on public.parent_student_links;
create policy parent_links_select_authorized
on public.parent_student_links for select to authenticated
using (
    public.yhms_can_manage_school(school_id)
    or (
        status = 'active'
        and exists (
            select 1
            from public.parents p
            where p.id = parent_student_links.parent_id
              and p.school_id = parent_student_links.school_id
              and p.user_id = (select auth.uid())
              and p.status = 'active'
              and p.archived_at is null
        )
    )
);

drop policy if exists parent_links_insert_school_managers
    on public.parent_student_links;
create policy parent_links_insert_school_managers
on public.parent_student_links for insert to authenticated
with check (
    public.yhms_can_manage_school(school_id)
);

drop policy if exists parent_links_update_school_managers
    on public.parent_student_links;
create policy parent_links_update_school_managers
on public.parent_student_links for update to authenticated
using (public.yhms_can_manage_school(school_id))
with check (public.yhms_can_manage_school(school_id));

drop policy if exists parent_links_delete_school_managers
    on public.parent_student_links;
create policy parent_links_delete_school_managers
on public.parent_student_links for delete to authenticated
using (public.yhms_can_manage_school(school_id));

-- Parent accounts may read only explicitly linked students.
drop policy if exists students_select_linked_parent
    on public.students;
create policy students_select_linked_parent
on public.students for select to authenticated
using (
    exists (
        select 1
        from public.parent_student_links l
        join public.parents p on p.id = l.parent_id
        where l.student_id = students.id
          and l.school_id = students.school_id
          and l.status = 'active'
          and l.can_view_academic_progress
          and p.user_id = (select auth.uid())
          and p.status = 'active'
          and p.archived_at is null
    )
);

grant select, insert, update, delete
    on public.parents to authenticated;

grant select, insert, update, delete
    on public.parent_student_links to authenticated;

commit;