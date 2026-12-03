-- ============================================================================
-- YHMS Migration 017: Muraja'ah (Revision) Management Engine
-- Strictly separated from New Memorisation (Hifz)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Muraja'ah Plans / Schedules
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.murajaah_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    assigned_by_teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
    plan_name VARCHAR(100) NOT NULL DEFAULT 'Daily Revision',
    target_type VARCHAR(20) NOT NULL CHECK (target_type IN ('surah', 'juz', 'page', 'custom')),
    start_surah INT NOT NULL CHECK (start_surah BETWEEN 1 AND 114),
    start_ayah INT NOT NULL CHECK (start_ayah >= 1),
    end_surah INT NOT NULL CHECK (end_surah BETWEEN 1 AND 114),
    end_ayah INT NOT NULL CHECK (end_ayah >= 1),
    daily_portion_pages NUMERIC(4,1) DEFAULT 1.0,
    frequency_per_week INT DEFAULT 5 CHECK (frequency_per_week BETWEEN 1 AND 7),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused', 'cancelled')),
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. Muraja'ah Daily Classroom Records
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.murajaah_daily_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    plan_id UUID REFERENCES public.murajaah_plans(id) ON DELETE SET NULL,
    teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    record_date DATE NOT NULL DEFAULT CURRENT_DATE,
    start_surah INT NOT NULL CHECK (start_surah BETWEEN 1 AND 114),
    start_ayah INT NOT NULL CHECK (start_ayah >= 1),
    end_surah INT NOT NULL CHECK (end_surah BETWEEN 1 AND 114),
    end_ayah INT NOT NULL CHECK (end_ayah >= 1),
    total_ayahs INT NOT NULL CHECK (total_ayahs >= 1),
    mistakes_count INT NOT NULL DEFAULT 0 CHECK (mistakes_count >= 0),
    hesitations_count INT NOT NULL DEFAULT 0 CHECK (hesitations_count >= 0),
    quality_rating VARCHAR(20) NOT NULL DEFAULT 'good' CHECK (quality_rating IN ('excellent', 'good', 'acceptable', 'needs_work', 'poor')),
    stability_impact VARCHAR(20) DEFAULT 'stable' CHECK (stability_impact IN ('strong', 'stable', 'shaky', 'critical')),
    teacher_notes TEXT,
    is_passed BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. Student Muraja'ah Stability Matrix (Per Juz or Surah)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.student_murajaah_stability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    juz_number INT CHECK (juz_number BETWEEN 1 AND 30),
    surah_number INT CHECK (surah_number BETWEEN 1 AND 114),
    stability_state VARCHAR(20) NOT NULL DEFAULT 'stable' CHECK (stability_state IN ('strong', 'stable', 'shaky', 'weak', 'critical')),
    last_revised_at TIMESTAMPTZ,
    revision_count INT NOT NULL DEFAULT 0,
    retention_score NUMERIC(5,2) DEFAULT 100.00 CHECK (retention_score BETWEEN 0 AND 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT student_portion_unique UNIQUE (student_id, juz_number, surah_number)
);

-- ----------------------------------------------------------------------------
-- 4. Muraja'ah Formal Assessments
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.murajaah_assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    plan_id UUID REFERENCES public.murajaah_plans(id) ON DELETE SET NULL,
    evaluator_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
    assessment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    juz_tested INT CHECK (juz_tested BETWEEN 1 AND 30),
    status VARCHAR(20) NOT NULL DEFAULT 'pass' CHECK (status IN ('pass', 'fail', 'conditional')),
    score NUMERIC(5,2) NOT NULL CHECK (score BETWEEN 0 AND 100),
    comments TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- Triggers
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_murajaah_plans_updated_at ON public.murajaah_plans;
CREATE TRIGGER trg_murajaah_plans_updated_at BEFORE UPDATE ON public.murajaah_plans FOR EACH ROW EXECUTE FUNCTION yhms_set_updated_at();

DROP TRIGGER IF EXISTS trg_murajaah_daily_records_updated_at ON public.murajaah_daily_records;
CREATE TRIGGER trg_murajaah_daily_records_updated_at BEFORE UPDATE ON public.murajaah_daily_records FOR EACH ROW EXECUTE FUNCTION yhms_set_updated_at();

DROP TRIGGER IF EXISTS trg_student_murajaah_stability_updated_at ON public.student_murajaah_stability;
CREATE TRIGGER trg_student_murajaah_stability_updated_at BEFORE UPDATE ON public.student_murajaah_stability FOR EACH ROW EXECUTE FUNCTION yhms_set_updated_at();

DROP TRIGGER IF EXISTS trg_murajaah_assessments_updated_at ON public.murajaah_assessments;
CREATE TRIGGER trg_murajaah_assessments_updated_at BEFORE UPDATE ON public.murajaah_assessments FOR EACH ROW EXECUTE FUNCTION yhms_set_updated_at();

-- ----------------------------------------------------------------------------
-- Enable RLS
-- ----------------------------------------------------------------------------
ALTER TABLE public.murajaah_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.murajaah_daily_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_murajaah_stability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.murajaah_assessments ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- RLS Policies
-- ----------------------------------------------------------------------------
-- Murajaah Plans
CREATE POLICY murajaah_plans_select ON public.murajaah_plans FOR SELECT USING (
    yhms_can_manage_school(school_id) OR yhms_teacher_can_access_student(student_id)
);
CREATE POLICY murajaah_plans_insert ON public.murajaah_plans FOR INSERT WITH CHECK (
    yhms_can_manage_school(school_id) OR yhms_teacher_can_access_student(student_id)
);
CREATE POLICY murajaah_plans_update ON public.murajaah_plans FOR UPDATE USING (
    yhms_can_manage_school(school_id) OR yhms_teacher_can_access_student(student_id)
);

-- Murajaah Daily Records
CREATE POLICY murajaah_daily_records_select ON public.murajaah_daily_records FOR SELECT USING (
    yhms_can_manage_school(school_id) OR yhms_teacher_can_access_student(student_id)
);
CREATE POLICY murajaah_daily_records_insert ON public.murajaah_daily_records FOR INSERT WITH CHECK (
    yhms_can_manage_school(school_id) OR yhms_teacher_can_access_student(student_id)
);

-- Murajaah Stability
CREATE POLICY murajaah_stability_select ON public.student_murajaah_stability FOR SELECT USING (
    yhms_teacher_can_access_student(student_id)
);
CREATE POLICY murajaah_stability_all ON public.student_murajaah_stability FOR ALL USING (
    yhms_teacher_can_access_student(student_id)
);

-- Murajaah Assessments
CREATE POLICY murajaah_assessments_select ON public.murajaah_assessments FOR SELECT USING (
    yhms_teacher_can_access_student(student_id)
);
CREATE POLICY murajaah_assessments_all ON public.murajaah_assessments FOR ALL USING (
    yhms_teacher_can_access_student(student_id)
);