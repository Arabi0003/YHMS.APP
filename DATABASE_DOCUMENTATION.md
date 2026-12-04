> Yalerima Technologies Limited - Yalerima Hifz Management System (YHMS) and HIFZ-MAINTENANCE

# DATABASE DOCUMENTATION
Migrations 001-021 in `database/`. Core: schools, school_memberships, user_roles, students, teachers, parents,
parent_student_links, classes, student_class_enrolments, school_groups, group_memberships, attendance_records,
assignments (+recipients/submissions/assessments), quran_* (canonical text), hifz_targets, hifz_daily_records,
hifz_assessments, student_hifz_progress, murajaah_*, student_murajaah_stability, student_risk_assessments,
audit_logs, yhms_audit_logs, administrator_audit_logs, yhms_system_alerts, yhms_report_history, support_*.
Rules: additive migrations only; no destructive change without backup + explicit authorisation.
021: removes forgeable insert policy on yhms_audit_logs; revokes client writes on both audit tables.
Gaps: no campuses, subscriptions, plans, payments, teacher attendance, exams, timetables tables yet.

022: maint_staff, maint_sessions, maint_recovery_codes, maint_login_attempts, maint_audit_events (append-only trigger); RLS on, no client policies.
