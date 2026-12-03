-- YHMS: Classes & Groups enrolment infrastructure
-- Adds student-class enrolments, group memberships, and group sessions.
-- No existing tables are modified. Safe to run at any time.

begin;

-- ── 1. Student ↔ Class enrolments ──────────────────────────────
-- A student can be enrolled in multiple classes.
-- This does NOT replace students.class_name (legacy free-text field).
-- The enrolment is the authoritative relationship going forward.

create table if not exists public.student_class_enrolments (
    id uuid primary key default gen_random_uuid(),
    school_id uuid not null references public.schools(id) on delete restrict,
    student_id uuid not null references public.students(id) on delete cascade,
    class_id uuid not null references public.classes(id) on delete cascade,
    status text not null default 'active'
        check (status in ('active', 'inactive', 'withdrawn', 'completed')),
    enrolled_by uuid references auth.users(id) on delete set null,
    enrolled_at timestamptz not null default now(),
    ended_at timestamptz,
    notes text,
    unique (student_id, class_id)
);

create index if not exists student_class_enrolments_class_idx
    on public.student_class_enrolments (class_id, status)
    where status = 'active';

create index if not exists student_class_enrolments_student_idx
    on public.student_class_enrolments (student_id, status);

-- ── 2. Group memberships ──────────────────────────────────────
-- Supports parents, students, and teachers joining groups.
-- Approval workflow: pending → approved / rejected.

create table if not exists public.group_memberships (
    id uuid primary key default gen_random_uuid(),
    school_id uuid not null references public.schools(id) on delete restrict,
    group_id uuid not null references public.school_groups(id) on delete cascade,
    member_type text not null
        check (member_type in ('parent', 'student', 'teacher')),
    member_id uuid not null,  -- references parents.id, students.id, or teachers.id
    status text not null default 'pending'
        check (status in ('pending', 'approved', 'rejected', 'removed')),
    approved_by uuid references auth.users(id) on delete set null,
    joined_at timestamptz,
    created_at timestamptz not null default now(),
    notes text,
    unique (group_id, member_type, member_id)
);

create index if not exists group_memberships_group_idx
    on public.group_memberships (group_id, status);

create index if not exists group_memberships_member_idx
    on public.group_memberships (member_type, member_id, status);

-- ── 3. Group sessions (online learning) ───────────────────────
-- No video integration. meeting_link is a plain URL field.

create table if not exists public.group_sessions (
    id uuid primary key default gen_random_uuid(),
    school_id uuid not null references public.schools(id) on delete restrict,
    group_id uuid not null references public.school_groups(id) on delete cascade,
    title text not null,
    description text,
    scheduled_at timestamptz not null,
    duration_minutes integer,
    teacher_id uuid references public.teachers(id) on delete set null,
    meeting_link text,
    status text not null default 'scheduled'
        check (status in ('scheduled', 'in_progress', 'completed', 'cancelled')),
    notes text,
    created_by uuid references auth.users(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint group_session_title_not_blank
        check (length(trim(title)) > 0)
);

create index if not exists group_sessions_group_date_idx
    on public.group_sessions (group_id, scheduled_at desc);

create index if not exists group_sessions_teacher_idx
    on public.group_sessions (teacher_id)
    where teacher_id is not null;

-- ── RLS ────────────────────────────────────────────────────────

alter table public.student_class_enrolments enable row level security;
alter table public.group_memberships enable row level security;
alter table public.group_sessions enable row level security;

-- Enrolments: school managers full access
drop policy if exists "yhms enrolments manage school"
    on public.student_class_enrolments;
create policy "yhms enrolments manage school"
    on public.student_class_enrolments
    for all to authenticated
    using (public.yhms_can_manage_school(school_id))
    with check (public.yhms_can_manage_school(school_id));

-- Enrolments: parents can view their linked children's enrolments
drop policy if exists "yhms enrolments view linked parent"
    on public.student_class_enrolments;
create policy "yhms enrolments view linked parent"
    on public.student_class_enrolments
    for select to authenticated
    using (
        exists (
            select 1
            from public.parent_student_links l
            join public.parents p on p.id = l.parent_id
            where l.student_id = student_class_enrolments.student_id
              and l.school_id = student_class_enrolments.school_id
              and l.status = 'active'
              and p.user_id = (select auth.uid())
              and p.status = 'active'
              and p.archived_at is null
        )
    );

-- Group memberships: school managers full access
drop policy if exists "yhms group memberships manage school"
    on public.group_memberships;
create policy "yhms group memberships manage school"
    on public.group_memberships
    for all to authenticated
    using (public.yhms_can_manage_school(school_id))
    with check (public.yhms_can_manage_school(school_id));

-- Group memberships: parents can view their own memberships
drop policy if exists "yhms group memberships view own"
    on public.group_memberships;
create policy "yhms group memberships view own"
    on public.group_memberships
    for select to authenticated
    using (
        member_type = 'parent'
        and exists (
            select 1 from public.parents p
            where p.id = group_memberships.member_id
              and p.user_id = (select auth.uid())
              and p.status = 'active'
        )
    );

-- Group sessions: school managers full access
drop policy if exists "yhms group sessions manage school"
    on public.group_sessions;
create policy "yhms group sessions manage school"
    on public.group_sessions
    for all to authenticated
    using (public.yhms_can_manage_school(school_id))
    with check (public.yhms_can_manage_school(school_id));

-- Group sessions: group members can view sessions
drop policy if exists "yhms group sessions view members"
    on public.group_sessions;
create policy "yhms group sessions view members"
    on public.group_sessions
    for select to authenticated
    using (
        exists (
            select 1 from public.group_memberships gm
            where gm.group_id = group_sessions.group_id
              and gm.status = 'approved'
              and gm.school_id = group_sessions.school_id
              and (
                  (gm.member_type = 'parent' and exists (
                      select 1 from public.parents p
                      where p.id = gm.member_id and p.user_id = (select auth.uid())
                  ))
                  or (gm.member_type = 'student' and exists (
                      select 1 from public.students s
                      join public.parent_student_links l on l.student_id = s.id
                      join public.parents p on p.id = l.parent_id
                      where s.id = gm.member_id and p.user_id = (select auth.uid())
                  ))
              )
        )
    );

-- Triggers for updated_at
drop trigger if exists group_sessions_set_updated_at on public.group_sessions;
create trigger group_sessions_set_updated_at
    before update on public.group_sessions
    for each row execute function public.yhms_set_updated_at();

-- Grants
grant select, insert, update, delete on public.student_class_enrolments to authenticated;
grant select, insert, update, delete on public.group_memberships to authenticated;
grant select, insert, update, delete on public.group_sessions to authenticated;

commit;