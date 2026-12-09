-- Migration: 20261209000500_curriculum_lessons_exercises.sql
-- Purpose: Personalized learning paths, modules, lessons, content, exercises, and progress tracking.

CREATE TABLE public.learning_paths (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE RESTRICT,
  target_level_code VARCHAR(4) NOT NULL REFERENCES public.language_levels(code),
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  focus_areas_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  generated_by_ai BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_learning_paths_user_active ON public.learning_paths(user_id, is_active);

CREATE TRIGGER trg_learning_paths_updated_at
  BEFORE UPDATE ON public.learning_paths
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.learning_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  path_id UUID NOT NULL REFERENCES public.learning_paths(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  level_code VARCHAR(4) NOT NULL REFERENCES public.language_levels(code),
  title VARCHAR(180) NOT NULL,
  objective TEXT NOT NULL,
  order_index SMALLINT NOT NULL DEFAULT 0,
  status VARCHAR(24) NOT NULL DEFAULT 'available'
    CHECK (status IN ('locked', 'available', 'in_progress', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_learning_modules_path_order ON public.learning_modules(path_id, order_index);

CREATE TRIGGER trg_learning_modules_updated_at
  BEFORE UPDATE ON public.learning_modules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES public.learning_modules(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE RESTRICT,
  level_code VARCHAR(4) NOT NULL REFERENCES public.language_levels(code),
  lesson_type VARCHAR(24) NOT NULL DEFAULT 'mixed'
    CHECK (lesson_type IN ('vocabulary', 'grammar', 'reading', 'listening', 'writing', 'speaking', 'mixed')),
  title VARCHAR(180) NOT NULL,
  objective TEXT NOT NULL,
  estimated_minutes SMALLINT NOT NULL DEFAULT 10 CHECK (estimated_minutes BETWEEN 1 AND 120),
  order_index SMALLINT NOT NULL DEFAULT 0,
  is_ai_generated BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lessons_module_order ON public.lessons(module_id, order_index);
CREATE INDEX idx_lessons_user_id ON public.lessons(user_id);

CREATE TRIGGER trg_lessons_updated_at
  BEFORE UPDATE ON public.lessons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.lesson_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  content_type VARCHAR(32) NOT NULL
    CHECK (content_type IN ('explanation', 'dialogue', 'reading_passage', 'audio_script', 'grammar_rule', 'tip')),
  title VARCHAR(180) NOT NULL,
  body TEXT NOT NULL,
  translation TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  order_index SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lesson_content_lesson_order ON public.lesson_content(lesson_id, order_index);

CREATE TRIGGER trg_lesson_content_updated_at
  BEFORE UPDATE ON public.lesson_content
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  skill_area VARCHAR(24) NOT NULL
    CHECK (skill_area IN ('vocabulary', 'grammar', 'reading', 'listening', 'writing', 'speaking')),
  exercise_type VARCHAR(32) NOT NULL
    CHECK (exercise_type IN ('multiple_choice', 'fill_blank', 'translate', 'sentence_order', 'writing_prompt', 'speaking_prompt', 'listening_comprehension')),
  prompt TEXT NOT NULL,
  instruction TEXT NOT NULL DEFAULT '',
  learning_objective TEXT NOT NULL,
  correct_answer TEXT NOT NULL,
  explanation TEXT NOT NULL DEFAULT '',
  difficulty SMALLINT NOT NULL DEFAULT 2 CHECK (difficulty BETWEEN 1 AND 5),
  order_index SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_exercises_lesson_order ON public.exercises(lesson_id, order_index);

CREATE TRIGGER trg_exercises_updated_at
  BEFORE UPDATE ON public.exercises
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.exercise_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  option_text TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  order_index SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_exercise_options_exercise_order ON public.exercise_options(exercise_id, order_index);

CREATE TRIGGER trg_exercise_options_updated_at
  BEFORE UPDATE ON public.exercise_options
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.user_lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  status VARCHAR(24) NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started', 'in_progress', 'completed')),
  score NUMERIC(5, 2) CHECK (score BETWEEN 0 AND 100),
  xp_earned INTEGER NOT NULL DEFAULT 0 CHECK (xp_earned >= 0),
  attempts_count INTEGER NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, lesson_id)
);

CREATE INDEX idx_user_lesson_progress_user_status ON public.user_lesson_progress(user_id, status);

CREATE TRIGGER trg_user_lesson_progress_updated_at
  BEFORE UPDATE ON public.user_lesson_progress
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.exercise_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  user_answer TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  error_severity VARCHAR(16) NOT NULL DEFAULT 'none'
    CHECK (error_severity IN ('none', 'minor', 'major')),
  score NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (score BETWEEN 0 AND 100),
  ai_feedback_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_exercise_attempts_user_lesson ON public.exercise_attempts(user_id, lesson_id, created_at DESC);

CREATE TRIGGER trg_exercise_attempts_updated_at
  BEFORE UPDATE ON public.exercise_attempts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
