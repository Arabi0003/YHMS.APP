-- ============================================================
-- 013_assignments.sql
-- YHMS: Comprehensive Hifz & Academic Assignment Management System
-- ============================================================

begin;

-- 1. ASSIGNMENTS TABLE
create table if not exists public.assignments (
    id                          uuid primary key default gen_random_uuid(),
    school_id                   uuid not null references public.schools(id) on delete restrict,
    title                       text not null check (length(trim(title)) > 0),
    description                 text,
    category                    text not null default 'new_hifz'
        check (category in (
            'new_hifz', 'murajaah', 'recent_revision', 'distant_revision',
            'tilawah', 'tajweed', 'hifz_assessment', 'surah_memorisation',
            'hadith_memorisation', 'islamic_studies', 'custom'
        )),
    status                      text not null default 'published'
        check (status in ('draft', 'scheduled', 'published', 'completed', 'cancelled', 'archived')),

    -- Qur'an specific details
    surah_number                int check (surah_number between 1 and 114),
    surah_name_ar               text,
    surah_name_en               text,
    ayah_start                  int check (ayah_start >= 1),
    ayah_end                    int check (ayah_end >= 1),
    juz_number                  int check (juz_number between 1 and 30),
    hizb_number                 int check (hizb_number between 1 and 60),
    rub_number                  int check (rub_number between 1 and 240),
    page_start                  int check (page_start between 1 and 604),
    page_end                    int check (page_end between 1 and 604),
    target_repetitions          int default 1 check (target_repetitions >= 1),
    expected_duration_minutes   int check (expected_duration_minutes > 0),

    -- Dates & Schedule
    start_date                  timestamptz not null default now(),
    due_date                    timestamptz not null,
    grace_period_days           int default 0 check (grace_period_days >= 0),

    -- Author metadata
    created_by                  uuid references auth.users(id) on delete set null,
    teacher_id                  uuid references public.teachers(id) on delete set null,
    created_at                  timestamptz not null default now(),
    updated_at                  timestamptz not null default now(),
    archived_at                 timestamptz
);

-- 2. ASSIGNMENT RECIPIENTS TABLE
create table if not exists public.assignment_recipients (
    id                          uuid primary key default gen_random_uuid(),
    school_id                   uuid not null references public.schools(id) on delete restrict,
    assignment_id               uuid not null references public.assignments(id) on delete cascade,
    target_type                 text not null check (target_type in ('all', 'class', 'group', 'student')),
    target_class_id             uuid references public.classes(id) on delete cascade,
    target_group_id             uuid references public.school_groups(id) on delete cascade,
    target_student_id           uuid references public.students(id) on delete cascade,
    individual_target_notes     text,
    created_at                  timestamptz not null default now()
);

-- 3. ASSIGNMENT SUBMISSIONS TABLE
create table if not exists public.assignment_submissions (
    id                          uuid primary key default gen_random_uuid(),
    school_id                   uuid not null references public.schools(id) on delete restrict,
    assignment_id               uuid not null references public.assignments(id) on delete cascade,
    student_id                  uuid not null references public.students(id) on delete cascade,
    status                      text not null default 'pending'
        check (status in (
            'pending', 'in_progress', 'submitted', 'awaiting_review',
            'reviewed', 'passed', 'needs_improvement', 'resubmission_required', 'overdue'
        )),
    surah_number                int,
    ayah_start                  int,
    ayah_end                    int,
    repetitions_completed       int default 0,
    student_notes               text,
    audio_url                   text,
    submitted_at                timestamptz,
    created_at                  timestamptz not null default now(),
    updated_at                  timestamptz not null default now(),
    unique (assignment_id, student_id)
);

-- 4. ASSIGNMENT ASSESSMENTS TABLE
create table if not exists public.assignment_assessments (
    id                          uuid primary key default gen_random_uuid(),
    submission_id               uuid not null references public.assignment_submissions(id) on delete cascade,
    evaluator_user_id           uuid references auth.users(id) on delete set null,
    evaluator_teacher_id        uuid references public.teachers(id) on delete set null,
    
    -- Scoring Rubric
    memorisation_accuracy       numeric(5,2) check (memorisation_accuracy between 0 and 100),
    fluency_score               numeric(5,2) check (fluency_score between 0 and 100),
    tajweed_score               numeric(5,2) check (tajweed_score between 0 and 100),
    makharij_score              numeric(5,2) check (makharij_score between 0 and 100),
    overall_score               numeric(5,2) check (overall_score between 0 and 100),
    
    -- Mistakes Breakdown
    omitted_verses_count        int default 0,
    substituted_words_count     int default 0,
    hesitations_count           int default 0,
    
    result                      text not null default 'passed'
        check (result in ('passed', 'needs_improvement', 'repeat_required')),
    grade_level                 text,
    written_feedback            text,
    audio_feedback_url          text,
    assessed_at                 timestamptz not null default now(),
    created_at                  timestamptz not null default now()
);

-- INDEXES FOR FAST FILTERING
create index if not exists idx_assignments_school_due on public.assignments(school_id, due_date desc);
create index if not exists idx_assignments_category on public.assignments(school_id, category);
create index if not exists idx_recipients_assignment on public.assignment_recipients(assignment_id);
create index if not exists idx_submissions_assignment on public.assignment_submissions(assignment_id);
create index if not exists idx_submissions_student on public.assignment_submissions(student_id);
create index if not exists idx_assessments_submission on public.assignment_assessments(submission_id);

-- ROW LEVEL SECURITY POLICIES
alter table public.assignments enable row level security;
alter table public.assignment_recipients enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.assignment_assessments enable row level security;

-- School Admins Policy (Super Admin & School Admin)
drop policy if exists "yhms assignments manage school" on public.assignments;
create policy "yhms assignments manage school" on public.assignments for all to authenticated
    using (public.yhms_can_manage_school(school_id))
    with check (public.yhms_can_manage_school(school_id));

drop policy if exists "yhms recipients manage school" on public.assignment_recipients;
create policy "yhms recipients manage school" on public.assignment_recipients for all to authenticated
    using (public.yhms_can_manage_school(school_id))
    with check (public.yhms_can_manage_school(school_id));

drop policy if exists "yhms submissions manage school" on public.assignment_submissions;
create policy "yhms submissions manage school" on public.assignment_submissions for all to authenticated
    using (public.yhms_can_manage_school(school_id))
    with check (public.yhms_can_manage_school(school_id));

drop policy if exists "yhms assessments manage school" on public.assignment_assessments;
create policy "yhms assessments manage school" on public.assignment_assessments for all to authenticated
    using (exists (
        select 1 from public.assignment_submissions sub
        where sub.id = assignment_assessments.submission_id
          and public.yhms_can_manage_school(sub.school_id)
    ))
    with check (exists (
        select 1 from public.assignment_submissions sub
        where sub.id = assignment_assessments.submission_id
          and public.yhms_can_manage_school(sub.school_id)
    ));

-- TRIGGERS
drop trigger if exists assignments_set_updated_at on public.assignments;
create trigger assignments_set_updated_at
    before update on public.assignments
    for each row execute function public.yhms_set_updated_at();

drop trigger if exists submissions_set_updated_at on public.assignment_submissions;
create trigger submissions_set_updated_at
    before update on public.assignment_submissions
    for each row execute function public.yhms_set_updated_at();

-- GRANTS
grant select, insert, update, delete on public.assignments to authenticated;
grant select, insert, update, delete on public.assignment_recipients to authenticated;
grant select, insert, update, delete on public.assignment_submissions to authenticated;
grant select, insert, update, delete on public.assignment_assessments to authenticated;

commit;