-- ============================================================
-- 014_support_enhancements.sql
-- YHMS Support Request Enhancements — Extended Categories & Constraints
-- ============================================================

begin;

alter table public.support_requests drop constraint if exists support_requests_category_check;

alter table public.support_requests add constraint support_requests_category_check 
check (category in (
    'login_access', 'password_reset', 'student_management', 'teacher_management',
    'classes_groups', 'quran_hifz', 'murajaah_revision', 'attendance',
    'assignments_submissions', 'recitation_audio', 'parent_portal', 'student_portal',
    'notifications', 'reports_results', 'financial_fees', 'technical',
    'data_correction', 'feedback', 'general', 'other'
));

commit;