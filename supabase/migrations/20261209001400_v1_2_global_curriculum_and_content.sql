-- Migration: 20261209001400_v1_2_global_curriculum_and_content.sql
-- Purpose: Expand domains to 11, expand exercise types, add pedagogical unit fields,
--          enforce mastery-gated progression, and add content validation audit table.

-- 1. Expand domains across learning_objectives, curriculum_units, lessons, exercises, skill_mastery
ALTER TABLE public.learning_objectives
  DROP CONSTRAINT IF EXISTS learning_objectives_domain_check,
  ADD CONSTRAINT learning_objectives_domain_check CHECK (domain IN (
    'grammar', 'vocabulary', 'reading', 'listening', 'writing', 'speaking',
    'pronunciation', 'functional_communication', 'academic_english', 'business_english', 'exam_prep'
  ));

ALTER TABLE public.curriculum_units
  DROP CONSTRAINT IF EXISTS curriculum_units_domain_check,
  ADD CONSTRAINT curriculum_units_domain_check CHECK (domain IN (
    'grammar', 'vocabulary', 'reading', 'listening', 'writing', 'speaking',
    'pronunciation', 'functional_communication', 'academic_english', 'business_english', 'exam_prep'
  )),
  ADD COLUMN IF NOT EXISTS scenario_tag VARCHAR(64),
  ADD COLUMN IF NOT EXISTS learning_objectives_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS prerequisites_summary TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS teaching_explanation TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS examples_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS guided_practice_notes TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS assessment_criteria TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS common_mistakes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS review_recommendations TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS min_mastery_threshold SMALLINT NOT NULL DEFAULT 70 CHECK (min_mastery_threshold BETWEEN 50 AND 100);

ALTER TABLE public.lessons
  DROP CONSTRAINT IF EXISTS lessons_domain_check,
  DROP CONSTRAINT IF EXISTS lessons_lesson_type_check,
  ADD CONSTRAINT lessons_domain_check CHECK (domain IN (
    'grammar', 'vocabulary', 'reading', 'listening', 'writing', 'speaking',
    'pronunciation', 'functional_communication', 'academic_english', 'business_english', 'exam_prep'
  )),
  ADD CONSTRAINT lessons_lesson_type_check CHECK (lesson_type IN (
    'vocabulary', 'grammar', 'reading', 'listening', 'writing', 'speaking',
    'pronunciation', 'functional_communication', 'academic_english', 'business_english', 'exam_prep', 'mixed'
  )),
  ADD COLUMN IF NOT EXISTS scenario_tag VARCHAR(64),
  ADD COLUMN IF NOT EXISTS min_pass_score SMALLINT NOT NULL DEFAULT 70 CHECK (min_pass_score BETWEEN 50 AND 100);

ALTER TABLE public.exercises
  DROP CONSTRAINT IF EXISTS exercises_skill_area_check,
  DROP CONSTRAINT IF EXISTS exercises_exercise_type_check,
  ADD CONSTRAINT exercises_skill_area_check CHECK (skill_area IN (
    'vocabulary', 'grammar', 'reading', 'listening', 'writing', 'speaking',
    'pronunciation', 'functional_communication', 'academic_english', 'business_english', 'exam_prep'
  )),
  ADD CONSTRAINT exercises_exercise_type_check CHECK (exercise_type IN (
    'multiple_choice', 'fill_blank', 'translate', 'sentence_order', 'word_ordering',
    'sentence_construction', 'sentence_transformation', 'error_correction',
    'reading_comprehension', 'listening_comprehension', 'vocabulary_recall',
    'contextual_vocabulary', 'grammar_application', 'short_writing',
    'long_form_writing', 'conversation_response', 'open_ended',
    'writing_prompt', 'speaking_prompt'
  ));

ALTER TABLE public.skill_mastery
  DROP CONSTRAINT IF EXISTS skill_mastery_skill_area_check,
  ADD CONSTRAINT skill_mastery_skill_area_check CHECK (skill_area IN (
    'vocabulary', 'grammar', 'reading', 'listening', 'writing', 'speaking',
    'pronunciation', 'functional_communication', 'academic_english', 'business_english', 'exam_prep'
  ));

-- 2. Content Intelligence Validation Reports (admin/catalog audit log)
CREATE TABLE IF NOT EXISTS public.content_validation_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  language_code VARCHAR(10) NOT NULL REFERENCES public.languages(code) ON DELETE CASCADE,
  total_units INTEGER NOT NULL DEFAULT 0,
  total_lessons INTEGER NOT NULL DEFAULT 0,
  total_exercises INTEGER NOT NULL DEFAULT 0,
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  errors_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  warnings_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  coverage_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  validated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.content_validation_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Content validation reports readable by authenticated"
  ON public.content_validation_reports FOR SELECT TO authenticated USING (true);

-- 3. Mastery-Gated Prerequisite Check Function (students must achieve >= min_pass_score to unlock dependents)
CREATE OR REPLACE FUNCTION public.is_lesson_unlocked_for_user(p_lesson_id UUID, p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1
    FROM public.lesson_prerequisites lp
    JOIN public.lessons prereq ON prereq.id = lp.prerequisite_lesson_id
    LEFT JOIN public.user_lesson_progress ulp
      ON ulp.lesson_id = prereq.id
     AND ulp.user_id = p_user_id
    WHERE lp.lesson_id = p_lesson_id
      AND (
        ulp.status IS DISTINCT FROM 'completed'
        OR COALESCE(ulp.score, 0) < prereq.min_pass_score
      )
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_lesson_unlocked_for_user(UUID, UUID) TO authenticated, service_role;
