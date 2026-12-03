-- YHMS: additive, school-scoped administrator RLS policies.
-- Existing policies are preserved.
-- Permissions must be granted explicitly for each school.

begin;

-- Schools
create policy "admins read assigned schools"
on public.schools for select to authenticated
using (public.yhms_has_administrator_permission('schools.read', id));

create policy "admins update assigned schools"
on public.schools for update to authenticated
using (public.yhms_has_administrator_permission('schools.update', id))
with check (public.yhms_has_administrator_permission('schools.update', id));

-- Students
create policy "admins read assigned school students"
on public.students for select to authenticated
using (public.yhms_has_administrator_permission('students.read', school_id));

create policy "admins create assigned school students"
on public.students for insert to authenticated
with check (public.yhms_has_administrator_permission('students.create', school_id));

create policy "admins update assigned school students"
on public.students for update to authenticated
using (public.yhms_has_administrator_permission('students.update', school_id))
with check (public.yhms_has_administrator_permission('students.update', school_id));

create policy "admins delete assigned school students"
on public.students for delete to authenticated
using (public.yhms_has_administrator_permission('students.delete', school_id));

-- Teachers
create policy "admins read assigned school teachers"
on public.teachers for select to authenticated
using (public.yhms_has_administrator_permission('teachers.read', school_id));

create policy "admins create assigned school teachers"
on public.teachers for insert to authenticated
with check (public.yhms_has_administrator_permission('teachers.create', school_id));

create policy "admins update assigned school teachers"
on public.teachers for update to authenticated
using (public.yhms_has_administrator_permission('teachers.update', school_id))
with check (public.yhms_has_administrator_permission('teachers.update', school_id));

create policy "admins delete assigned school teachers"
on public.teachers for delete to authenticated
using (public.yhms_has_administrator_permission('teachers.delete', school_id));

-- Classes
create policy "admins read assigned school classes"
on public.classes for select to authenticated
using (public.yhms_has_administrator_permission('classes.read', school_id));

create policy "admins create assigned school classes"
on public.classes for insert to authenticated
with check (public.yhms_has_administrator_permission('classes.create', school_id));

create policy "admins update assigned school classes"
on public.classes for update to authenticated
using (public.yhms_has_administrator_permission('classes.update', school_id))
with check (public.yhms_has_administrator_permission('classes.update', school_id));

create policy "admins delete assigned school classes"
on public.classes for delete to authenticated
using (public.yhms_has_administrator_permission('classes.delete', school_id));

-- School groups
create policy "admins read assigned school groups"
on public.school_groups for select to authenticated
using (public.yhms_has_administrator_permission('groups.read', school_id));

create policy "admins create assigned school groups"
on public.school_groups for insert to authenticated
with check (public.yhms_has_administrator_permission('groups.create', school_id));

create policy "admins update assigned school groups"
on public.school_groups for update to authenticated
using (public.yhms_has_administrator_permission('groups.update', school_id))
with check (public.yhms_has_administrator_permission('groups.update', school_id));

create policy "admins delete assigned school groups"
on public.school_groups for delete to authenticated
using (public.yhms_has_administrator_permission('groups.delete', school_id));

-- Parents
create policy "admins read assigned school parents"
on public.parents for select to authenticated
using (public.yhms_has_administrator_permission('parents.read', school_id));

create policy "admins create assigned school parents"
on public.parents for insert to authenticated
with check (public.yhms_has_administrator_permission('parents.create', school_id));

create policy "admins update assigned school parents"
on public.parents for update to authenticated
using (public.yhms_has_administrator_permission('parents.update', school_id))
with check (public.yhms_has_administrator_permission('parents.update', school_id));

create policy "admins delete assigned school parents"
on public.parents for delete to authenticated
using (public.yhms_has_administrator_permission('parents.delete', school_id));

-- Parent/student links
create policy "admins read assigned school parent links"
on public.parent_student_links for select to authenticated
using (public.yhms_has_administrator_permission('parent_links.read', school_id));

create policy "admins create assigned school parent links"
on public.parent_student_links for insert to authenticated
with check (public.yhms_has_administrator_permission('parent_links.create', school_id));

create policy "admins update assigned school parent links"
on public.parent_student_links for update to authenticated
using (public.yhms_has_administrator_permission('parent_links.update', school_id))
with check (public.yhms_has_administrator_permission('parent_links.update', school_id));

create policy "admins delete assigned school parent links"
on public.parent_student_links for delete to authenticated
using (public.yhms_has_administrator_permission('parent_links.delete', school_id));

-- Teacher/class assignments
create policy "admins read assigned school teacher class assignments"
on public.teacher_class_assignments for select to authenticated
using (public.yhms_has_administrator_permission('teacher_class_assignments.read', school_id));

create policy "admins create assigned school teacher class assignments"
on public.teacher_class_assignments for insert to authenticated
with check (public.yhms_has_administrator_permission('teacher_class_assignments.create', school_id));

create policy "admins update assigned school teacher class assignments"
on public.teacher_class_assignments for update to authenticated
using (public.yhms_has_administrator_permission('teacher_class_assignments.update', school_id))
with check (public.yhms_has_administrator_permission('teacher_class_assignments.update', school_id));

create policy "admins delete assigned school teacher class assignments"
on public.teacher_class_assignments for delete to authenticated
using (public.yhms_has_administrator_permission('teacher_class_assignments.delete', school_id));

-- Teacher/group assignments
create policy "admins read assigned school teacher group assignments"
on public.teacher_group_assignments for select to authenticated
using (public.yhms_has_administrator_permission('teacher_group_assignments.read', school_id));

create policy "admins create assigned school teacher group assignments"
on public.teacher_group_assignments for insert to authenticated
with check (public.yhms_has_administrator_permission('teacher_group_assignments.create', school_id));

create policy "admins update assigned school teacher group assignments"
on public.teacher_group_assignments for update to authenticated
using (public.yhms_has_administrator_permission('teacher_group_assignments.update', school_id))
with check (public.yhms_has_administrator_permission('teacher_group_assignments.update', school_id));

create policy "admins delete assigned school teacher group assignments"
on public.teacher_group_assignments for delete to authenticated
using (public.yhms_has_administrator_permission('teacher_group_assignments.delete', school_id));

-- Dashboard notifications
create policy "admins read assigned school notifications"
on public.dashboard_notifications for select to authenticated
using (public.yhms_has_administrator_permission('notifications.read', school_id));

create policy "admins update assigned school notifications"
on public.dashboard_notifications for update to authenticated
using (public.yhms_has_administrator_permission('notifications.update', school_id))
with check (public.yhms_has_administrator_permission('notifications.update', school_id));

commit;
