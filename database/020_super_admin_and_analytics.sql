    -- YHMS: 020_super_admin_and_analytics.sql
    -- Super Administrator Monitoring, Early-Warning, Audit & Analytics Foundation

    begin;

    -- 1. System Audit Logs
    create table if not exists public.yhms_audit_logs (
        id uuid primary key default gen_random_uuid(),
        actor_user_id uuid references auth.users(id) on delete set null,
        actor_role text,
        school_id uuid references public.schools(id) on delete cascade,
        action text not null,
        module text not null,
        details jsonb not null default '{}'::jsonb,
        ip_address text,
        created_at timestamptz not null default now(),
        constraint yhms_audit_action_not_blank check (length(trim(action)) > 0)
    );

    create index if not exists yhms_audit_logs_created_idx on public.yhms_audit_logs (created_at desc);
    create index if not exists yhms_audit_logs_school_idx on public.yhms_audit_logs (school_id, created_at desc);
    create index if not exists yhms_audit_logs_actor_idx on public.yhms_audit_logs (actor_user_id, created_at desc);

    -- 2. Early Warning & Intelligence Alerts
    create table if not exists public.yhms_system_alerts (
        id uuid primary key default gen_random_uuid(),
        school_id uuid references public.schools(id) on delete cascade,
        alert_type text not null,
        severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
        title text not null,
        description text not null,
        affected_entity_type text,
        affected_entity_id uuid,
        status text not null default 'open' check (status in ('open', 'investigating', 'resolved', 'dismissed')),
        assigned_to uuid references auth.users(id) on delete set null,
        resolution_notes text,
        created_at timestamptz not null default now(),
        resolved_at timestamptz
    );

    create index if not exists yhms_system_alerts_status_idx on public.yhms_system_alerts (status, severity, created_at desc);
    create index if not exists yhms_system_alerts_school_idx on public.yhms_system_alerts (school_id, status);

    -- 3. Report Generation & Audit History
    create table if not exists public.yhms_report_history (
        id uuid primary key default gen_random_uuid(),
        generated_by uuid not null references auth.users(id) on delete cascade,
        school_id uuid references public.schools(id) on delete cascade,
        report_name text not null,
        report_type text not null,
        export_format text not null check (export_format in ('csv', 'pdf', 'excel', 'word')),
        file_size_bytes bigint default 0,
        parameters jsonb not null default '{}'::jsonb,
        created_at timestamptz not null default now()
    );

    create index if not exists yhms_report_history_generated_idx on public.yhms_report_history (generated_by, created_at desc);
    create index if not exists yhms_report_history_school_idx on public.yhms_report_history (school_id, created_at desc);

    -- RLS Enablement
    alter table public.yhms_audit_logs enable row level security;
    alter table public.yhms_system_alerts enable row level security;
    alter table public.yhms_report_history enable row level security;

    -- Policies for yhms_audit_logs
    drop policy if exists "Super admins read all audit logs" on public.yhms_audit_logs;
    create policy "Super admins read all audit logs" on public.yhms_audit_logs
        for select to authenticated using (public.yhms_is_super_admin());

    drop policy if exists "School admins read school audit logs" on public.yhms_audit_logs;
    create policy "School admins read school audit logs" on public.yhms_audit_logs
        for select to authenticated using (school_id is not null and public.yhms_can_manage_school(school_id));

    drop policy if exists "System inserts audit logs" on public.yhms_audit_logs;
    create policy "System inserts audit logs" on public.yhms_audit_logs
        for insert to authenticated with check (true);

    -- Policies for yhms_system_alerts
    drop policy if exists "Super admins manage system alerts" on public.yhms_system_alerts;
    create policy "Super admins manage system alerts" on public.yhms_system_alerts
        for all to authenticated using (public.yhms_is_super_admin()) with check (public.yhms_is_super_admin());

    drop policy if exists "School admins view school alerts" on public.yhms_system_alerts;
    create policy "School admins view school alerts" on public.yhms_system_alerts
        for select to authenticated using (school_id is not null and public.yhms_can_manage_school(school_id));

    -- Policies for yhms_report_history
    drop policy if exists "Super admins manage report history" on public.yhms_report_history;
    create policy "Super admins manage report history" on public.yhms_report_history
        for all to authenticated using (public.yhms_is_super_admin()) with check (public.yhms_is_super_admin());

    drop policy if exists "Users read own report history" on public.yhms_report_history;
    create policy "Users read own report history" on public.yhms_report_history
        for select to authenticated using (generated_by = (select auth.uid()));

    commit;