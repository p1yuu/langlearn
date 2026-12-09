-- Migration: 20261209001100_v1_1_adaptive_and_srs.sql
-- Purpose: Additive V1.1 extensions for adaptive mastery, student mistakes, FSRS spaced repetition,
--          AI teaching memory, cost tracking, and learning recommendations.

-- 1. Extend learning_goals for exam preparation separation
ALTER TABLE public.learning_goals
  ADD COLUMN IF NOT EXISTS pathway_type VARCHAR(24) NOT NULL DEFAULT 'general'
    CHECK (pathway_type IN ('general', 'exam_prep')),
  ADD COLUMN IF NOT EXISTS exam_disclaimer TEXT;

-- 2. Extend vocabulary with rich lexical metadata
ALTER TABLE public.vocabulary
  ADD COLUMN IF NOT EXISTS definition TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS contextual_usage TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS synonyms_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS common_mistakes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS difficulty SMALLINT NOT NULL DEFAULT 2 CHECK (difficulty BETWEEN 1 AND 5);

-- 3. Extend user_vocabulary with FSRS-inspired SRS fields
ALTER TABLE public.user_vocabulary
  ADD COLUMN IF NOT EXISTS srs_state VARCHAR(16) NOT NULL DEFAULT 'new'
    CHECK (srs_state IN ('new', 'learning', 'review', 'mature', 'forgotten')),
  ADD COLUMN IF NOT EXISTS stability NUMERIC(8, 3) NOT NULL DEFAULT 1.0,
  ADD COLUMN IF NOT EXISTS difficulty_factor NUMERIC(5, 3) NOT NULL DEFAULT 5.0,
  ADD COLUMN IF NOT EXISTS reps INTEGER NOT NULL DEFAULT 0 CHECK (reps >= 0),
  ADD COLUMN IF NOT EXISTS lapses INTEGER NOT NULL DEFAULT 0 CHECK (lapses >= 0),
  ADD COLUMN IF NOT EXISTS last_rating SMALLINT CHECK (last_rating BETWEEN 1 AND 4),
  ADD COLUMN IF NOT EXISTS active_recall_passed BOOLEAN NOT NULL DEFAULT FALSE;

-- 4. Extend ai_conversations for Teaching Memory & 7 teaching modes
ALTER TABLE public.ai_conversations
  DROP CONSTRAINT IF EXISTS ai_conversations_mode_check;

ALTER TABLE public.ai_conversations
  ADD CONSTRAINT ai_conversations_mode_check
    CHECK (mode IN (
      'tutor', 'grammar_help', 'conversation_practice',
      'explain', 'practice', 'conversation', 'grammar', 'vocabulary', 'revision', 'exam_prep'
    )),
  ADD COLUMN IF NOT EXISTS context_summary TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS last_summarized_at TIMESTAMPTZ;

-- 5. Extend ai_messages & usage_limits for cost & prompt version observability
ALTER TABLE public.ai_messages
  ADD COLUMN IF NOT EXISTS estimated_cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS prompt_version VARCHAR(32) NOT NULL DEFAULT 'v1.1';

ALTER TABLE public.usage_limits
  ADD COLUMN IF NOT EXISTS monthly_estimated_cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0;

-- 6. Learning Objectives Catalog
CREATE TABLE IF NOT EXISTS public.learning_objectives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  level_code VARCHAR(4) NOT NULL REFERENCES public.language_levels(code),
  domain VARCHAR(32) NOT NULL
    CHECK (domain IN ('grammar', 'vocabulary', 'reading', 'listening', 'writing', 'speaking', 'functional_communication')),
  objective_key VARCHAR(120) NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (language_id, objective_key)
);

CREATE TRIGGER trg_learning_objectives_updated_at
  BEFORE UPDATE ON public.learning_objectives
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Skill & Objective Mastery Model
CREATE TABLE IF NOT EXISTS public.skill_mastery (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  skill_area VARCHAR(32) NOT NULL
    CHECK (skill_area IN ('vocabulary', 'grammar', 'reading', 'listening', 'writing', 'speaking', 'functional_communication')),
  objective_key VARCHAR(120) NOT NULL DEFAULT 'overall',
  mastery_score NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (mastery_score BETWEEN 0 AND 100),
  accuracy_rate NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (accuracy_rate BETWEEN 0 AND 100),
  attempts_count INTEGER NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
  recent_score NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (recent_score BETWEEN 0 AND 100),
  historical_score NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (historical_score BETWEEN 0 AND 100),
  difficulty_level SMALLINT NOT NULL DEFAULT 2 CHECK (difficulty_level BETWEEN 1 AND 5),
  confidence_score NUMERIC(4, 3) NOT NULL DEFAULT 0.500 CHECK (confidence_score BETWEEN 0 AND 1),
  consecutive_successes INTEGER NOT NULL DEFAULT 0 CHECK (consecutive_successes >= 0),
  consecutive_failures INTEGER NOT NULL DEFAULT 0 CHECK (consecutive_failures >= 0),
  last_practiced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, language_id, skill_area, objective_key)
);

CREATE INDEX IF NOT EXISTS idx_skill_mastery_user_lang ON public.skill_mastery(user_id, language_id);

CREATE TRIGGER trg_skill_mastery_updated_at
  BEFORE UPDATE ON public.skill_mastery
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. Student Mistakes Log
CREATE TABLE IF NOT EXISTS public.student_mistakes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  skill_area VARCHAR(32) NOT NULL,
  topic_key VARCHAR(120) NOT NULL,
  mistake_type VARCHAR(32) NOT NULL DEFAULT 'grammar'
    CHECK (mistake_type IN ('grammar', 'vocabulary', 'spelling', 'syntax', 'pragmatics', 'comprehension')),
  user_input TEXT NOT NULL,
  expected_output TEXT NOT NULL,
  explanation TEXT NOT NULL,
  occurrence_count INTEGER NOT NULL DEFAULT 1 CHECK (occurrence_count >= 1),
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_mistakes_user_active ON public.student_mistakes(user_id, language_id, resolved, created_at DESC);

CREATE TRIGGER trg_student_mistakes_updated_at
  BEFORE UPDATE ON public.student_mistakes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. Vocabulary Review History
CREATE TABLE IF NOT EXISTS public.vocabulary_review_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  vocabulary_id UUID NOT NULL REFERENCES public.vocabulary(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 4),
  review_type VARCHAR(24) NOT NULL CHECK (review_type IN ('recognition', 'recall', 'contextual', 'sentence_construction')),
  is_correct BOOLEAN NOT NULL,
  previous_state VARCHAR(16) NOT NULL,
  new_state VARCHAR(16) NOT NULL,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vocab_review_history_user ON public.vocabulary_review_history(user_id, reviewed_at DESC);

CREATE TRIGGER trg_vocab_review_history_updated_at
  BEFORE UPDATE ON public.vocabulary_review_history
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. Personalized Learning Recommendations
CREATE TABLE IF NOT EXISTS public.learning_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  recommendation_type VARCHAR(32) NOT NULL
    CHECK (recommendation_type IN ('next_lesson', 'weak_area_revision', 'vocab_review', 'writing_practice', 'speaking_practice', 'prerequisite_review')),
  title VARCHAR(200) NOT NULL,
  reason TEXT NOT NULL,
  target_lesson_id UUID REFERENCES public.lessons(id) ON DELETE SET NULL,
  target_skill VARCHAR(32),
  priority SMALLINT NOT NULL DEFAULT 1 CHECK (priority BETWEEN 1 AND 10),
  status VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_recommendations_user ON public.learning_recommendations(user_id, language_id, status, priority);

CREATE TRIGGER trg_learning_recommendations_updated_at
  BEFORE UPDATE ON public.learning_recommendations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
