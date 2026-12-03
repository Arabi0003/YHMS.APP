-- YHMS: Attendance Management
-- New table only. No existing tables modified. Safe to run at any time.

begin;

create table if not exists public.attendance_records (
    id uuid primary key default gen_random_uuid(),
    school_id uuid not null references public.schools(id) on delete restrict,
    class_id uuid not null references public.classes(id) on delete cascade,
    student_id uuid not null references public.students(id) on delete cascade,
    teacher_id uuid references public.teachers(id) on delete set null,
    attendance_date date not null,
    session_period text,
    status text not null
        check (status in ('present', 'absent', 'late', 'excused')),
    notes text,
    recorded_by uuid references auth.users(id) on delete set null,
    recorded_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (student_id, class_id, attendance_date, session_period)
);

create index if not exists attendance_class_date_idx
    on public.attendance_records (class_id, attendance_date desc);

create index if not exists attendance_student_date_idx
    on public.attendance_records (student_id, attendance_date desc);

create index if not exists attendance_school_date_idx
    on public.attendance_records (school_id, attendance_date desc);

create index if not exists attendance_status_idx
    on public.attendance_records (school_id, status, attendance_date);

-- RLS
alter table public.attendance_records enable row level security;

drop policy if exists "yhms attendance manage school"
    on public.attendance_records;
create policy "yhms attendance manage school"
    on public.attendance_records
    for all to authenticated
    using (public.yhms_can_manage_school(school_id))
    with check (public.yhms_can_manage_school(school_id));

-- Trigger
drop trigger if exists attendance_set_updated_at on public.attendance_records;
create trigger attendance_set_updated_at
    before update on public.attendance_records
    for each row execute function public.yhms_set_updated_at();

-- Grants
grant select, insert, update, delete on public.attendance_records to authenticated;

commit;