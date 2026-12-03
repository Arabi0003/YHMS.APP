-- YHMS: school-scoped administrator permissions
-- No accounts or permissions are granted by this migration.

begin;

alter table public.administrator_permissions
    add column if not exists school_id uuid
    references public.schools(id) on delete cascade;

-- Existing permission rows are not automatically assigned to a school.
-- Data permissions will require an explicit school assignment.

create index if not exists administrator_permissions_scope_idx
    on public.administrator_permissions
       (administrator_user_id, school_id, permission_key);

create or replace function public.yhms_has_administrator_permission(
    requested_permission text,
    requested_school_id uuid default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
    select
        public.yhms_is_super_admin()
        or exists (
            select 1
            from public.administrator_profiles ap
            join public.administrator_permissions perm
              on perm.administrator_user_id = ap.user_id
            where ap.user_id = (select auth.uid())
              and (
                    ap.status = 'active'
                    or (
                        ap.status = 'suspended'
                        and ap.suspended_until is not null
                        and ap.suspended_until <= now()
                    )
                  )
              and perm.permission_key = requested_permission
              and (
                    (
                        requested_school_id is null
                        and perm.school_id is null
                    )
                    or perm.school_id = requested_school_id
                  )
        );
$function$;

revoke all on function public.yhms_has_administrator_permission(text, uuid)
    from public, anon;

grant execute on function public.yhms_has_administrator_permission(text, uuid)
    to authenticated;

commit;cls
