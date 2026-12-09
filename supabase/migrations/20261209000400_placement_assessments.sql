-- Migration: 20261209000400_placement_assessments.sql
-- Purpose: A1-C2 placement tests, questions, and user answers.

CREATE TABLE public.placement_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE RESTRICT,
  status VARCHAR(24) NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  estimated_level_code VARCHAR(4) REFERENCES public.language_levels(code),
  verified_level_code VARCHAR(4) REFERENCES public.language_levels(code),
  overall_score NUMERIC(5, 2) CHECK (overall_score BETWEEN 0 AND 100),
  grammar_score NUMERIC(5, 2) CHECK (grammar_score BETWEEN 0 AND 100),
  vocabulary_score NUMERIC(5, 2) CHECK (vocabulary_score BETWEEN 0 AND 100),
  reading_score NUMERIC(5, 2) CHECK (reading_score BETWEEN 0 AND 100),
  writing_score NUMERIC(5, 2) CHECK (writing_score BETWEEN 0 AND 100),
  summary_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_placement_tests_user_lang ON public.placement_tests(user_id, language_id, created_at DESC);

CREATE TRIGGER trg_placement_tests_updated_at
  BEFORE UPDATE ON public.placement_tests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.placement_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  level_code VARCHAR(4) NOT NULL REFERENCES public.language_levels(code),
  skill_area VARCHAR(24) NOT NULL CHECK (skill_area IN ('grammar', 'vocabulary', 'reading', 'writing')),
  question_type VARCHAR(24) NOT NULL CHECK (question_type IN ('multiple_choice', 'fill_blank', 'short_written')),
  prompt TEXT NOT NULL,
  passage TEXT,
  options_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_answer TEXT NOT NULL,
  rubric TEXT,
  order_index SMALLINT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_placement_questions_lang_active ON public.placement_questions(language_id, is_active, order_index);

CREATE TRIGGER trg_placement_questions_updated_at
  BEFORE UPDATE ON public.placement_questions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.placement_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES public.placement_tests(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.placement_questions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_response TEXT NOT NULL,
  is_correct BOOLEAN,
  score NUMERIC(5, 2) CHECK (score BETWEEN 0 AND 100),
  ai_feedback_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (test_id, question_id)
);

CREATE INDEX idx_placement_answers_test_id ON public.placement_answers(test_id);
CREATE INDEX idx_placement_answers_user_id ON public.placement_answers(user_id);

CREATE TRIGGER trg_placement_answers_updated_at
  BEFORE UPDATE ON public.placement_answers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
