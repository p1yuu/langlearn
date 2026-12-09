-- Migration: 20261209001200_v1_1_curriculum_speaking_writing.sql
-- Purpose: Curriculum A1-C2 units/prerequisites, expanded exercise types, writing intelligence, and speaking intelligence.

-- 1. Curriculum Units (CEFR -> Domain -> Module -> Unit)
CREATE TABLE IF NOT EXISTS public.curriculum_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  level_code VARCHAR(4) NOT NULL REFERENCES public.language_levels(code),
  domain VARCHAR(32) NOT NULL
    CHECK (domain IN ('grammar', 'vocabulary', 'reading', 'listening', 'writing', 'speaking', 'functional_communication')),
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  order_index SMALLINT NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (language_id, level_code, domain, title)
);

CREATE TRIGGER trg_curriculum_units_updated_at
  BEFORE UPDATE ON public.curriculum_units
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Extend lessons for catalog curriculum & prerequisites
ALTER TABLE public.lessons
  ALTER COLUMN module_id DROP NOT NULL,
  ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.lessons
  ADD COLUMN IF NOT EXISTS unit_id UUID REFERENCES public.curriculum_units(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS domain VARCHAR(32) NOT NULL DEFAULT 'grammar'
    CHECK (domain IN ('grammar', 'vocabulary', 'reading', 'listening', 'writing', 'speaking', 'functional_communication')),
  ADD COLUMN IF NOT EXISTS is_catalog_template BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE public.lessons
  DROP CONSTRAINT IF EXISTS lessons_lesson_type_check;

ALTER TABLE public.lessons
  ADD CONSTRAINT lessons_lesson_type_check
    CHECK (lesson_type IN ('vocabulary', 'grammar', 'reading', 'listening', 'writing', 'speaking', 'functional_communication', 'mixed'));

-- 3. Lesson Prerequisites
CREATE TABLE IF NOT EXISTS public.lesson_prerequisites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  prerequisite_lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (lesson_id, prerequisite_lesson_id),
  CHECK (lesson_id <> prerequisite_lesson_id)
);

-- 4. Expand exercise types & add CEFR / rubric metadata
ALTER TABLE public.exercises
  DROP CONSTRAINT IF EXISTS exercises_skill_area_check,
  DROP CONSTRAINT IF EXISTS exercises_exercise_type_check;

ALTER TABLE public.exercises
  ADD CONSTRAINT exercises_skill_area_check
    CHECK (skill_area IN ('vocabulary', 'grammar', 'reading', 'listening', 'writing', 'speaking', 'functional_communication')),
  ADD CONSTRAINT exercises_exercise_type_check
    CHECK (exercise_type IN (
      'multiple_choice', 'fill_blank', 'translate', 'sentence_order',
      'sentence_construction', 'error_correction', 'reading_comprehension',
      'listening_comprehension', 'vocabulary_recall', 'grammar_application',
      'short_writing', 'open_ended', 'writing_prompt', 'speaking_prompt'
    )),
  ADD COLUMN IF NOT EXISTS cefr_level VARCHAR(4) REFERENCES public.language_levels(code),
  ADD COLUMN IF NOT EXISTS rubric_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS scoring_rules_json JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 5. Writing Intelligence Tables
CREATE TABLE IF NOT EXISTS public.writing_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE RESTRICT,
  task_type VARCHAR(32) NOT NULL
    CHECK (task_type IN ('short_message', 'paragraph', 'email', 'essay', 'description', 'opinion', 'academic')),
  prompt TEXT NOT NULL,
  submission_text TEXT NOT NULL,
  word_count INTEGER NOT NULL DEFAULT 0 CHECK (word_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_writing_submissions_user ON public.writing_submissions(user_id, created_at DESC);

CREATE TRIGGER trg_writing_submissions_updated_at
  BEFORE UPDATE ON public.writing_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.writing_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL UNIQUE REFERENCES public.writing_submissions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  corrected_version TEXT NOT NULL,
  errors_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  suggestions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  estimated_cefr VARCHAR(4) NOT NULL REFERENCES public.language_levels(code),
  overall_score NUMERIC(5, 2) NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
  grammar_score NUMERIC(5, 2) NOT NULL CHECK (grammar_score BETWEEN 0 AND 100),
  vocabulary_score NUMERIC(5, 2) NOT NULL CHECK (vocabulary_score BETWEEN 0 AND 100),
  coherence_score NUMERIC(5, 2) NOT NULL CHECK (coherence_score BETWEEN 0 AND 100),
  task_completion_score NUMERIC(5, 2) NOT NULL CHECK (task_completion_score BETWEEN 0 AND 100),
  follow_up_exercise_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_automated_estimate BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_writing_evaluations_updated_at
  BEFORE UPDATE ON public.writing_evaluations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Speaking Intelligence Table
CREATE TABLE IF NOT EXISTS public.speaking_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE RESTRICT,
  prompt TEXT NOT NULL,
  audio_storage_path TEXT,
  stt_provider VARCHAR(32) NOT NULL DEFAULT 'mock',
  transcript TEXT NOT NULL DEFAULT '',
  transcription_confidence NUMERIC(4, 3) NOT NULL DEFAULT 0 CHECK (transcription_confidence BETWEEN 0 AND 1),
  fluency_score NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (fluency_score BETWEEN 0 AND 100),
  grammar_score NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (grammar_score BETWEEN 0 AND 100),
  vocabulary_score NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (vocabulary_score BETWEEN 0 AND 100),
  pronunciation_feedback TEXT NOT NULL DEFAULT '',
  corrected_sentence TEXT NOT NULL DEFAULT '',
  phoneme_accuracy_supported BOOLEAN NOT NULL DEFAULT FALSE,
  feedback_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_speaking_sessions_user ON public.speaking_sessions(user_id, created_at DESC);

CREATE TRIGGER trg_speaking_sessions_updated_at
  BEFORE UPDATE ON public.speaking_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
