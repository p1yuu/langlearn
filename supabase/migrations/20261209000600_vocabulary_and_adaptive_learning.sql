-- Migration: 20261209000600_vocabulary_and_adaptive_learning.sql
-- Purpose: Vocabulary catalog, user spaced-repetition vocabulary mastery, and adaptive weak areas.

CREATE TABLE public.vocabulary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  level_code VARCHAR(4) NOT NULL REFERENCES public.language_levels(code),
  term VARCHAR(180) NOT NULL,
  translation_en VARCHAR(180) NOT NULL,
  part_of_speech VARCHAR(40) NOT NULL DEFAULT 'noun',
  phonetic VARCHAR(120),
  example_sentence TEXT NOT NULL DEFAULT '',
  example_translation TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (language_id, term)
);

CREATE INDEX idx_vocabulary_lang_level ON public.vocabulary(language_id, level_code);

CREATE TRIGGER trg_vocabulary_updated_at
  BEFORE UPDATE ON public.vocabulary
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.user_vocabulary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  vocabulary_id UUID NOT NULL REFERENCES public.vocabulary(id) ON DELETE CASCADE,
  mastery_score SMALLINT NOT NULL DEFAULT 0 CHECK (mastery_score BETWEEN 0 AND 100),
  times_reviewed INTEGER NOT NULL DEFAULT 0 CHECK (times_reviewed >= 0),
  times_correct INTEGER NOT NULL DEFAULT 0 CHECK (times_correct >= 0),
  next_review_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, vocabulary_id)
);

CREATE INDEX idx_user_vocabulary_due ON public.user_vocabulary(user_id, next_review_at);

CREATE TRIGGER trg_user_vocabulary_updated_at
  BEFORE UPDATE ON public.user_vocabulary
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.user_weak_areas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  skill_area VARCHAR(24) NOT NULL
    CHECK (skill_area IN ('vocabulary', 'grammar', 'reading', 'listening', 'writing', 'speaking')),
  topic_key VARCHAR(120) NOT NULL,
  topic_label VARCHAR(180) NOT NULL,
  mistake_count INTEGER NOT NULL DEFAULT 1 CHECK (mistake_count >= 1),
  last_mistake_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, language_id, skill_area, topic_key)
);

CREATE INDEX idx_user_weak_areas_active ON public.user_weak_areas(user_id, language_id, resolved, mistake_count DESC);

CREATE TRIGGER trg_user_weak_areas_updated_at
  BEFORE UPDATE ON public.user_weak_areas
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
