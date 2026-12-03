-- ============================================================
-- 016_hifz_engine.sql
-- YHMS: Dedicated Qur'an Hifz (New Memorisation) Engine
-- ============================================================

begin;

create extension if not exists pgcrypto;

-- 1. TEACHER STUDENT ACCESS SECURITY HELPER
create or replace function public.yhms_teacher_can_access_student(p_student_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
    v_user_id uuid;
    v_teacher_id uuid;
    v_student_school_id uuid;
begin
    v_user_id := auth.uid();
    if v_user_id is null then
        return false;
    end if;

    -- 1. Super Admins
    if public.yhms_is_super_admin() then
        return true;
    end if;

    -- Get student school
    select school_id into v_student_school_id
    from public.students
    where id = p_student_id and archived_at is null;

    if v_student_school_id is null then
        return false;
    end if;

    -- 2. School Admins
    if public.yhms_can_manage_school(v_student_school_id) then
        return true;
    end if;

    -- 3. Check if user is an active teacher in the same school
    select id into v_teacher_id
    from public.teachers
    where user_id = v_user_id
      and school_id = v_student_school_id
      and status = 'active'
      and archived_at is null;

    if v_teacher_id is null then
        return false;
    end if;

    -- 4. Check if student shares an active class or group assigned to this teacher
    if exists (
        select 1
        from public.student_class_enrolments sce
        join public.teacher_class_assignments tca on tca.class_id = sce.class_id
        where sce.student_id = p_student_id
          and sce.status = 'active'
          and tca.teacher_id = v_teacher_id
          and tca.status = 'active'
    ) or exists (
        select 1
        from public.group_memberships gm
        join public.teacher_group_assignments tga on tga.group_id = gm.group_id
        where gm.member_type = 'student'
          and gm.member_id = p_student_id
          and gm.status = 'approved'
          and tga.teacher_id = v_teacher_id
          and tga.status = 'active'
    ) then
        return true;
    end if;

    return false;
end;
$$;


-- 2. HIFZ TARGETS TABLE
create table if not exists public.hifz_targets (
    id                          uuid primary key default gen_random_uuid(),
    school_id                   uuid not null references public.schools(id) on delete restrict,
    student_id                  uuid not null references public.students(id) on delete cascade,
    teacher_id                  uuid references public.teachers(id) on delete set null,
    class_id                    uuid references public.classes(id) on delete set null,
    group_id                    uuid references public.school_groups(id) on delete set null,
    mushaf_edition_id           uuid references public.quran_mushaf_editions(id) on delete set null,

    -- Qur'an Range
    start_surah                 int not null check (start_surah between 1 and 114),
    start_ayah                  int not null check (start_ayah >= 1),
    end_surah                   int not null check (end_surah between 1 and 114),
    end_ayah                    int not null check (end_ayah >= 1),

    -- Automatically Computed Boundaries
    page_start                  int check (page_start between 1 and 604),
    page_end                    int check (page_end between 1 and 604),
    juz_start                   int check (juz_start between 1 and 30),
    juz_end                     int check (juz_end between 1 and 30),
    total_ayahs                 int not null check (total_ayahs >= 1),

    -- Mode & Quantities
    target_mode                 text not null default 'fixed_range'
        check (target_mode in ('fixed_range', 'daily_quantity', 'page_quantity')),
    daily_ayah_quantity         int check (daily_ayah_quantity >= 1),
    daily_page_quantity         numeric(4,2) check (daily_page_quantity > 0),
    quantity_label              text,

    frequency                   text not null default 'daily'
        check (frequency in ('once', 'daily', 'weekly', 'custom')),

    start_date                  date not null default current_date,
    due_date                    date not null,
    completion_criteria        text default 'teacher_verified',
    status                      text not null default 'active'
        check (status in ('active', 'paused', 'completed', 'cancelled', 'superseded')),

    notes                       text,
    created_by                  uuid references auth.users(id) on delete set null,
    created_at                  timestamptz not null default now(),
    updated_at                  timestamptz not null default now(),
    archived_at                 timestamptz
);


-- 3. HIFZ TARGET ADJUSTMENTS TABLE (Immutable Change History)
create table if not exists public.hifz_target_adjustments (
    id                          uuid primary key default gen_random_uuid(),
    school_id                   uuid not null references public.schools(id) on delete restrict,
    target_id                   uuid not null references public.hifz_targets(id) on delete cascade,
    previous_snapshot           jsonb not null,
    new_snapshot                jsonb not null,
    reason                      text not null check (length(trim(reason)) > 0),
    adjusted_by                 uuid references auth.users(id) on delete set null,
    adjusted_at                 timestamptz not null default now()
);


-- 4. HIFZ DAILY RECORDS TABLE (Daily Classroom Performance)
create table if not exists public.hifz_daily_records (
    id                          uuid primary key default gen_random_uuid(),
    school_id                   uuid not null references public.schools(id) on delete restrict,
    student_id                  uuid not null references public.students(id) on delete cascade,
    teacher_id                  uuid references public.teachers(id) on delete set null,
    class_id                    uuid references public.classes(id) on delete set null,
    target_id                   uuid references public.hifz_targets(id) on delete set null,

    record_date                 date not null default current_date,
    session_period              text default 'main',

    -- Assigned Range for the Day
    assigned_start_surah        int check (assigned_start_surah between 1 and 114),
    assigned_start_ayah         int check (assigned_start_ayah >= 1),
    assigned_end_surah          int check (assigned_end_surah between 1 and 114),
    assigned_end_ayah           int check (assigned_end_ayah >= 1),

    -- Actual Presented Range
    presented_start_surah       int check (presented_start_surah between 1 and 114),
    presented_start_ayah        int check (presented_start_ayah >= 1),
    presented_end_surah         int check (presented_end_surah between 1 and 114),
    presented_end_ayah          int check (presented_end_ayah >= 1),

    pages_covered               numeric(4,2) default 0 check (pages_covered >= 0),
    ayahs_presented_count       int default 0 check (ayahs_presented_count >= 0),

    -- Lifecycle Flags
    portion_attempted           boolean not null default false,
    portion_presented           boolean not null default false,
    portion_assessed            boolean not null default false,
    portion_verified_memorised  boolean not null default false,

    teacher_comments            text,
    follow_up_action            text,

    recorded_by                 uuid references auth.users(id) on delete set null,
    recorded_at                 timestamptz not null default now(),
    updated_at                  timestamptz not null default now(),

    unique (student_id, record_date, session_period)
);


-- 5. HIFZ ASSESSMENTS TABLE (Teacher Evaluation & Scoring)
create table if not exists public.hifz_assessments (
    id                          uuid primary key default gen_random_uuid(),
    school_id                   uuid not null references public.schools(id) on delete restrict,
    daily_record_id             uuid not null references public.hifz_daily_records(id) on delete cascade,
    student_id                  uuid not null references public.students(id) on delete cascade,
    evaluator_teacher_id        uuid references public.teachers(id) on delete set null,
    evaluator_user_id           uuid references auth.users(id) on delete set null,

    -- Scoring Rubric (0 - 100)
    memorisation_accuracy       numeric(5,2) check (memorisation_accuracy between 0 and 100),
    sequence_accuracy           numeric(5,2) check (sequence_accuracy between 0 and 100),
    fluency_score               numeric(5,2) check (fluency_score between 0 and 100),
    tajweed_score               numeric(5,2) check (tajweed_score between 0 and 100),
    makharij_score              numeric(5,2) check (makharij_score between 0 and 100),
    overall_score               numeric(5,2) check (overall_score between 0 and 100),

    -- Mistakes Breakdown
    omitted_ayahs_count         int default 0 check (omitted_ayahs_count >= 0),
    substituted_words_count     int default 0 check (substituted_words_count >= 0),
    repeated_ayahs_count        int default 0 check (repeated_ayahs_count >= 0),
    hesitations_count           int default 0 check (hesitations_count >= 0),

    result                      text not null default 'verified'
        check (result in ('verified', 'needs_improvement', 'repeat_required', 'not_presented')),

    grade_label                 text,
    written_feedback            text,

    assessed_at                 timestamptz not null default now(),
    created_at                  timestamptz not null default now()
);


-- 6. STUDENT HIFZ PROGRESS LEDGER (Verified Memorised Map)
create table if not exists public.student_hifz_progress (
    id                          uuid primary key default gen_random_uuid(),
    school_id                   uuid not null references public.schools(id) on delete restrict,
    student_id                  uuid not null references public.students(id) on delete cascade,

    start_surah                 int not null check (start_surah between 1 and 114),
    start_ayah                  int not null check (start_ayah >= 1),
    end_surah                   int not null check (end_surah between 1 and 114),
    end_ayah                    int not null check (end_ayah >= 1),

    total_ayahs                 int not null check (total_ayahs >= 1),
    page_start                  int check (page_start between 1 and 604),
    page_end                    int check (page_end between 1 and 604),
    juz_start                   int check (juz_start between 1 and 30),
    juz_end                     int check (juz_end between 1 and 30),

    verified_at                 timestamptz not null default now(),
    verified_by_teacher_id      uuid references public.teachers(id) on delete set null,
    source_assessment_id        uuid references public.hifz_assessments(id) on delete set null,

    status                      text not null default 'active'
        check (status in ('active', 'superseded')),

    created_at                  timestamptz not null default now()
);


-- INDEXES
create index if not exists idx_hifz_targets_student on public.hifz_targets (school_id, student_id, status);
create index if not exists idx_hifz_targets_dates on public.hifz_targets (school_id, start_date, due_date);
create index if not exists idx_hifz_daily_records_student_date on public.hifz_daily_records (school_id, student_id, record_date desc);
create index if not exists idx_hifz_daily_records_class_date on public.hifz_daily_records (school_id, class_id, record_date desc);
create index if not exists idx_hifz_assessments_daily on public.hifz_assessments (daily_record_id);
create index if not exists idx_hifz_assessments_student on public.hifz_assessments (school_id, student_id);
create index if not exists idx_hifz_progress_student on public.student_hifz_progress (school_id, student_id, status);


-- ROW LEVEL SECURITY POLICIES
alter table public.hifz_targets enable row level security;
alter table public.hifz_target_adjustments enable row level security;
alter table public.hifz_daily_records enable row level security;
alter table public.hifz_assessments enable row level security;
alter table public.student_hifz_progress enable row level security;

-- Policies for School Admin & Authorized Teachers
drop policy if exists "hifz_targets_manage" on public.hifz_targets;
create policy "hifz_targets_manage" on public.hifz_targets for all to authenticated
    using (
        public.yhms_can_manage_school(school_id) or
        public.yhms_teacher_can_access_student(student_id)
    )
    with check (
        public.yhms_can_manage_school(school_id) or
        public.yhms_teacher_can_access_student(student_id)
    );

drop policy if exists "hifz_adjustments_manage" on public.hifz_target_adjustments;
create policy "hifz_adjustments_manage" on public.hifz_target_adjustments for all to authenticated
    using (public.yhms_can_manage_school(school_id))
    with check (public.yhms_can_manage_school(school_id));

drop policy if exists "hifz_daily_records_manage" on public.hifz_daily_records;
create policy "hifz_daily_records_manage" on public.hifz_daily_records for all to authenticated
    using (
        public.yhms_can_manage_school(school_id) or
        public.yhms_teacher_can_access_student(student_id)
    )
    with check (
        public.yhms_can_manage_school(school_id) or
        public.yhms_teacher_can_access_student(student_id)
    );

drop policy if exists "hifz_assessments_manage" on public.hifz_assessments;
create policy "hifz_assessments_manage" on public.hifz_assessments for all to authenticated
    using (
        public.yhms_can_manage_school(school_id) or
        public.yhms_teacher_can_access_student(student_id)
    )
    with check (
        public.yhms_can_manage_school(school_id) or
        public.yhms_teacher_can_access_student(student_id)
    );

drop policy if exists "student_hifz_progress_manage" on public.student_hifz_progress;
create policy "student_hifz_progress_manage" on public.student_hifz_progress for all to authenticated
    using (
        public.yhms_can_manage_school(school_id) or
        public.yhms_teacher_can_access_student(student_id)
    )
    with check (
        public.yhms_can_manage_school(school_id) or
        public.yhms_teacher_can_access_student(student_id)
    );


-- TRIGGERS
drop trigger if exists hifz_targets_set_updated_at on public.hifz_targets;
create trigger hifz_targets_set_updated_at
    before update on public.hifz_targets
    for each row execute function public.yhms_set_updated_at();

drop trigger if exists hifz_daily_records_set_updated_at on public.hifz_daily_records;
create trigger hifz_daily_records_set_updated_at
    before update on public.hifz_daily_records
    for each row execute function public.yhms_set_updated_at();


-- GRANTS
grant select, insert, update, delete on public.hifz_targets to authenticated;
grant select, insert, update, delete on public.hifz_target_adjustments to authenticated;
grant select, insert, update, delete on public.hifz_daily_records to authenticated;
grant select, insert, update, delete on public.hifz_assessments to authenticated;
grant select, insert, update, delete on public.student_hifz_progress to authenticated;
grant execute on function public.yhms_teacher_can_access_student to authenticated;

commit;