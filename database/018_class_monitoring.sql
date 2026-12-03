-- Phase 5: Teacher and Class Monitoring & Bulk Entry Infrastructure
-- Uses canonical YHMS schema: classes, teachers, students, student_class_enrolments

begin;

-- 1. Class Daily Summary View
create or replace view public.view_class_daily_summary as
select 
    c.id as class_id,
    c.school_id,
    c.name as class_name,
    c.code as class_code,
    count(distinct e.student_id) filter (where e.status = 'active') as active_students_count
from public.classes c
left join public.student_class_enrolments e on c.id = e.class_id
where c.archived_at is null
group by c.id, c.school_id, c.name, c.code;

-- 2. Helper function to fetch class roster with latest Hifz and Muraja'ah status
create or replace function public.yhms_get_class_roster(
    p_class_id uuid,
    p_date date default current_date
)
returns table (
    student_id uuid,
    first_name text,
    last_name text,
    admission_number text,
    hifz_record_id uuid,
    hifz_presented boolean,
    hifz_pages numeric,
    hifz_start_surah integer,
    hifz_start_ayah integer,
    hifz_end_surah integer,
    hifz_end_ayah integer,
    hifz_rating text,
    murajaah_record_id uuid,
    murajaah_passed boolean,
    murajaah_start_surah integer,
    murajaah_start_ayah integer,
    murajaah_end_surah integer,
    murajaah_end_ayah integer,
    murajaah_quality text,
    murajaah_mistakes integer,
    murajaah_hesitations integer
)
language plpgsql
security definer
set search_path = public
as $$
begin
    return query
    select 
        s.id as student_id,
        s.first_name,
        s.last_name,
        s.admission_number,
        hdr.id as hifz_record_id,
        coalesce(hdr.portion_presented, false) as hifz_presented,
        coalesce(hdr.pages_covered, 0) as hifz_pages,
        hdr.presented_start_surah as hifz_start_surah,
        hdr.presented_start_ayah as hifz_start_ayah,
        hdr.presented_end_surah as hifz_end_surah,
        hdr.presented_end_ayah as hifz_end_ayah,
        ha.grade as hifz_rating,
        mdr.id as murajaah_record_id,
        coalesce(mdr.is_passed, false) as murajaah_passed,
        mdr.start_surah as murajaah_start_surah,
        mdr.start_ayah as murajaah_start_ayah,
        mdr.end_surah as murajaah_end_surah,
        mdr.end_ayah as murajaah_end_ayah,
        mdr.quality_rating as murajaah_quality,
        coalesce(mdr.mistakes_count, 0) as murajaah_mistakes,
        coalesce(mdr.hesitations_count, 0) as murajaah_hesitations
    from public.student_class_enrolments sce
    join public.students s on s.id = sce.student_id
    left join public.hifz_daily_records hdr 
        on hdr.student_id = s.id 
        and hdr.record_date = p_date
    left join public.hifz_assessments ha
        on ha.daily_record_id = hdr.id
    left join public.murajaah_daily_records mdr 
        on mdr.student_id = s.id 
        and mdr.record_date = p_date
    where sce.class_id = p_class_id
      and sce.status = 'active'
      and s.archived_at is null
    order by s.first_name, s.last_name;
end;
$$;

grant select on public.view_class_daily_summary to authenticated;
grant execute on function public.yhms_get_class_roster(uuid, date) to authenticated;

commit;
