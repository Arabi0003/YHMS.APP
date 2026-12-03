-- ============================================================
-- 012_audit_log.sql
-- YHMS Audit Log System — Immutable activity log
-- ============================================================

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id     UUID        NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id       UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  user_name     TEXT,
  user_role     TEXT,
  module        TEXT        NOT NULL CHECK (module IN (
                  'auth','students','teachers','classes','groups',
                  'assignments','attendance','support','roles','system')),
  action        TEXT        NOT NULL CHECK (action IN (
                  'create','read','update','delete',
                  'login','logout','status_change')),
  target_type   TEXT,
  target_id     UUID,
  description   TEXT,
  description_ar TEXT,
  metadata      JSONB       DEFAULT '{}'::jsonb,
  ip_address    INET,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_audit_logs_school_created
  ON public.audit_logs(school_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_school_module_action
  ON public.audit_logs(school_id, module, action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user
  ON public.audit_logs(user_id);

-- Enable RLS
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- SELECT: school admins/managers can view their own school logs
CREATE POLICY "School admins/managers can view audit logs"
  ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING (yhms_can_manage_school(school_id));

-- NO INSERT policy for regular users.
-- Inserts happen via service-role key in src/lib/audit.ts (bypasses RLS).
-- NO UPDATE policy — audit records are immutable.
-- NO DELETE policy — audit records are immutable.

COMMENT ON TABLE public.audit_logs IS
  'Immutable audit log of all important YHMS activities. No UPDATE or DELETE allowed.';