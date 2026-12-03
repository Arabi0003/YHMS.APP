create table if not exists public.dashboard_notifications (
    id uuid primary key default gen_random_uuid(),
    school_id uuid not null references public.schools(id) on delete cascade,
    event_type text not null check (
        event_type in ('student_registered', 'teacher_registered', 'parent_registered')
    ),
    entity_type text not null check (
        entity_type in ('students', 'teachers', 'parents')
    ),
    entity_id uuid not null,
    title text not null,
    message text not null,
    actor_user_id uuid references auth.users(id) on delete set null,
    created_at timestamptz not null default now(),
    read_at timestamptz
);

create index if not exists dashboard_notifications_school_created_idx
    on public.dashboard_notifications (school_id, created_at desc);

create index if not exists dashboard_notifications_unread_idx
    on public.dashboard_notifications (school_id, created_at desc)
    where read_at is null;

alter table public.dashboard_notifications enable row level security;

drop policy if exists "School managers read dashboard notifications"
    on public.dashboard_notifications;

create policy "School managers read dashboard notifications"
    on public.dashboard_notifications
    for select
    to authenticated
    using (public.yhms_can_manage_school(school_id));

drop policy if exists "School managers update dashboard notifications"
    on public.dashboard_notifications;

create policy "School managers update dashboard notifications"
    on public.dashboard_notifications
    for update
    to authenticated
    using (public.yhms_can_manage_school(school_id))
    with check (public.yhms_can_manage_school(school_id));

grant select, update on public.dashboard_notifications to authenticated;

create or replace function public.yhms_record_registration_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_entity_type text := TG_TABLE_NAME;
    v_event_type text;
    v_title text;
    v_message text;
begin
    if TG_TABLE_NAME = 'students' then
        v_event_type := 'student_registered';
        v_title := 'New student registered';
        v_message := concat_ws(
            ' ',
            nullif(trim(NEW.first_name || ' ' || NEW.last_name), ''),
            'was registered.'
        );
    elsif TG_TABLE_NAME = 'teachers' then
        v_event_type := 'teacher_registered';
        v_title := 'New teacher registered';
        v_message := concat_ws(
            ' ',
            nullif(trim(NEW.first_name || ' ' || NEW.last_name), ''),
            'was registered.'
        );
    elsif TG_TABLE_NAME = 'parents' then
        v_event_type := 'parent_registered';
        v_title := 'New parent registered';
        v_message := concat_ws(
            ' ',
            nullif(trim(NEW.first_name || ' ' || NEW.last_name), ''),
            'was registered.'
        );
    else
        return NEW;
    end if;

    insert into public.dashboard_notifications (
        school_id,
        event_type,
        entity_type,
        entity_id,
        title,
        message,
        actor_user_id
    )
    values (
        NEW.school_id,
        v_event_type,
        v_entity_type,
        NEW.id,
        v_title,
        v_message,
        NEW.created_by
    );

    return NEW;
end;
$$;

drop trigger if exists yhms_student_registration_notification on public.students;
create trigger yhms_student_registration_notification
after insert on public.students
for each row execute function public.yhms_record_registration_notification();

drop trigger if exists yhms_teacher_registration_notification on public.teachers;
create trigger yhms_teacher_registration_notification
after insert on public.teachers
for each row execute function public.yhms_record_registration_notification();

drop trigger if exists yhms_parent_registration_notification on public.parents;
create trigger yhms_parent_registration_notification
after insert on public.parents
for each row execute function public.yhms_record_registration_notification();

do $$
begin
    if exists (
        select 1 from pg_publication where pubname = 'supabase_realtime'
    ) and not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = 'dashboard_notifications'
    ) then
        alter publication supabase_realtime
            add table public.dashboard_notifications;
    end if;
end;
$$;
