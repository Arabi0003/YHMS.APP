-- ============================================================
-- 019_smart_risk_engine.sql
-- YHMS: Smart Target & Risk Engine
-- Completely separates Hifz pace from Muraja'ah stability
-- ============================================================

begin;

-- 1. Create Risk Assessments Table
create table if not exists public.student_risk_assessments (
    id                          uuid primary key default gen_random_uuid(),
    school_id                   uuid not null references public.schools(id) on delete restrict,
    student_id                  uuid not null references public.students(id) on delete cascade,
    overall_status              text not null check (overall_status in ('on_track', 'needs_attention', 'at_risk', 'critical')),
    hifz_status                 text not null check (hifz_status in ('on_track', 'needs_attention', 'at_risk', 'critical')),
    murajaah_status             text not null check (murajaah_status in ('on_track', 'needs_attention', 'at_risk', 'critical')),
    hifz_gap_days               int not null default 0,
    murajaah_gap_days           int not null default 0,
    weak_juz_count              int not null default 0,
    explanation_json            jsonb not null default '{}'::jsonb,
    last_evaluated_at          timestamptz not null default now(),
    created_at                  timestamptz not null default now(),
    updated_at                  timestamptz not null default now(),
    unique (student_id)
);

-- Index for dashboard filtering by status
create index if not exists risk_status_idx 
    on public.student_risk_assessments (school_id, overall_status);

-- 2. Evaluation Engine Function
create or replace function public.yhms_evaluate_student_risk(p_student_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_school_id uuid;
    v_last_hifz_date date;
    v_last_murajaah_date date;
    v_hifz_gap_days int := 0;
    v_murajaah_gap_days int := 0;
    v_weak_juz_count int := 0;
    
    v_hifz_status text := 'on_track';
    v_murajaah_status text := 'on_track';
    v_overall_status text := 'on_track';
    
    v_reasons_en text[] := array[]::text[];
    v_reasons_ar text[] := array[]::text[];
    v_result jsonb;
begin
    -- Get student school
    select school_id into v_school_id
    from public.students
    where id = p_student_id and archived_at is null;

    if v_school_id is null then
        return jsonb_build_object('error', 'Student not found or archived');
    end if;

    -- Evaluate Hifz Recitation Recency
    select max(record_date) into v_last_hifz_date
    from public.hifz_daily_records
    where student_id = p_student_id and portion_presented = true;

    if v_last_hifz_date is null then
        v_hifz_gap_days := 14; -- Default 2 weeks gap if never presented
    else
        v_hifz_gap_days := (current_date - v_last_hifz_date);
    end if;

    if v_hifz_gap_days >= 7 then
        v_hifz_status := 'critical';
        v_reasons_en := array_append(v_reasons_en, 'No new Hifz recited for over 7 days.');
        v_reasons_ar := array_append(v_reasons_ar, 'لم يتم تسميع حفظ جديد لأكثر من 7 أيام.');
    elsif v_hifz_gap_days >= 4 then
        v_hifz_status := 'at_risk';
        v_reasons_en := array_append(v_reasons_en, 'No new Hifz recited for 4-6 days.');
        v_reasons_ar := array_append(v_reasons_ar, 'لم يتم تسميع حفظ جديد لمدة 4-6 أيام.');
    elsif v_hifz_gap_days >= 2 then
        v_hifz_status := 'needs_attention';
        v_reasons_en := array_append(v_reasons_en, 'No new Hifz recited for 2-3 days.');
        v_reasons_ar := array_append(v_reasons_ar, 'لم يتم تسميع حفظ جديد لمدة 2-3 أيام.');
    end if;

    -- Evaluate Muraja'ah Revision Recency
    select max(record_date) into v_last_murajaah_date
    from public.murajaah_daily_records
    where student_id = p_student_id;

    if v_last_murajaah_date is null then
        v_murajaah_gap_days := 14;
    else
        v_murajaah_gap_days := (current_date - v_last_murajaah_date);
    end if;

    if v_murajaah_gap_days >= 7 then
        v_murajaah_status := 'critical';
        v_reasons_en := array_append(v_reasons_en, 'No Muraja''ah revision logged for over 7 days.');
        v_reasons_ar := array_append(v_reasons_ar, 'لم يتم تسجيل مراجعة لأكثر من 7 أيام.');
    elsif v_murajaah_gap_days >= 4 then
        v_murajaah_status := 'at_risk';
        v_reasons_en := array_append(v_reasons_en, 'No Muraja''ah revision logged for 4-6 days.');
        v_reasons_ar := array_append(v_reasons_ar, 'لم يتم تسجيل مراجعة لمدة 4-6 أيام.');
    elsif v_murajaah_gap_days >= 2 then
        v_murajaah_status := 'needs_attention';
        v_reasons_en := array_append(v_reasons_en, 'No Muraja''ah revision logged for 2-3 days.');
        v_reasons_ar := array_append(v_reasons_ar, 'لم يتم تسجيل مراجعة لمدة 2-3 أيام.');
    end if;

    -- Evaluate Muraja'ah Weak Portions
    select count(*) into v_weak_juz_count
    from public.student_murajaah_stability
    where student_id = p_student_id and stability_state in ('weak', 'critical');

    if v_weak_juz_count >= 3 then
        v_murajaah_status := 'critical';
        v_reasons_en := array_append(v_reasons_en, v_weak_juz_count || ' Juz marked in weak or critical stability state.');
        v_reasons_ar := array_append(v_reasons_ar, v_weak_juz_count || ' أجزاء في حالة تثبيت ضعيفة أو حرجة.');
    elsif v_weak_juz_count >= 1 then
        if v_murajaah_status in ('on_track', 'needs_attention') then
            v_murajaah_status := 'at_risk';
        end if;
        v_reasons_en := array_append(v_reasons_en, v_weak_juz_count || ' Juz marked in weak stability state.');
        v_reasons_ar := array_append(v_reasons_ar, v_weak_juz_count || ' أجزاء في حالة تثبيت ضعيفة.');
    end if;

    -- Overall Status Priority
    if v_hifz_status = 'critical' or v_murajaah_status = 'critical' then
        v_overall_status := 'critical';
    elsif v_hifz_status = 'at_risk' or v_murajaah_status = 'at_risk' then
        v_overall_status := 'at_risk';
    elsif v_hifz_status = 'needs_attention' or v_murajaah_status = 'needs_attention' then
        v_overall_status := 'needs_attention';
    else
        v_overall_status := 'on_track';
        v_reasons_en := array_append(v_reasons_en, 'Student is actively reciting Hifz and maintaining daily Muraja''ah.');
        v_reasons_ar := array_append(v_reasons_ar, 'الطالب يواصل الحفظ الجديد والمراجعة اليومية بشكل منتظم.');
    end if;

    -- Upsert Record
    insert into public.student_risk_assessments (
        school_id,
        student_id,
        overall_status,
        hifz_status,
        murajaah_status,
        hifz_gap_days,
        murajaah_gap_days,
        weak_juz_count,
        explanation_json,
        last_evaluated_at
    )
    values (
        v_school_id,
        p_student_id,
        v_overall_status,
        v_hifz_status,
        v_murajaah_status,
        v_hifz_gap_days,
        v_murajaah_gap_days,
        v_weak_juz_count,
        jsonb_build_object(
            'reasons_en', v_reasons_en,
            'reasons_ar', v_reasons_ar,
            'last_hifz_date', v_last_hifz_date,
            'last_murajaah_date', v_last_murajaah_date
        ),
        now()
    )
    on conflict (student_id) do update set
        overall_status = excluded.overall_status,
        hifz_status = excluded.hifz_status,
        murajaah_status = excluded.murajaah_status,
        hifz_gap_days = excluded.hifz_gap_days,
        murajaah_gap_days = excluded.murajaah_gap_days,
        weak_juz_count = excluded.weak_juz_count,
        explanation_json = excluded.explanation_json,
        last_evaluated_at = excluded.last_evaluated_at,
        updated_at = now();

    v_result := jsonb_build_object(
        'student_id', p_student_id,
        'overall_status', v_overall_status,
        'hifz_status', v_hifz_status,
        'murajaah_status', v_murajaah_status,
        'hifz_gap_days', v_hifz_gap_days,
        'murajaah_gap_days', v_murajaah_gap_days,
        'weak_juz_count', v_weak_juz_count,
        'reasons_en', v_reasons_en,
        'reasons_ar', v_reasons_ar
    );

    return v_result;
end;
$$;

-- RLS
alter table public.student_risk_assessments enable row level security;

drop policy if exists "risk_assessments_manage" on public.student_risk_assessments;
create policy "risk_assessments_manage" on public.student_risk_assessments for all to authenticated
    using (
        public.yhms_can_manage_school(school_id) or
        public.yhms_teacher_can_access_student(student_id)
    )
    with check (
        public.yhms_can_manage_school(school_id) or
        public.yhms_teacher_can_access_student(student_id)
    );

grant select, insert, update on public.student_risk_assessments to authenticated;
grant execute on function public.yhms_evaluate_student_risk to authenticated;

commit;
