-- Migration: 20261209000200_reference_catalog_tables.sql
-- Purpose: Administrative/catalog tables separated from user data.

CREATE TABLE public.languages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  native_name VARCHAR(100) NOT NULL,
  is_interface_supported BOOLEAN NOT NULL DEFAULT FALSE,
  is_learning_supported BOOLEAN NOT NULL DEFAULT TRUE,
  content_status VARCHAR(32) NOT NULL DEFAULT 'ai_dynamic'
    CHECK (content_status IN ('full', 'partial', 'ai_dynamic', 'coming_soon')),
  available_levels TEXT[] NOT NULL DEFAULT ARRAY['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
  sort_order SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_languages_updated_at
  BEFORE UPDATE ON public.languages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.language_levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(4) NOT NULL UNIQUE CHECK (code IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  rank SMALLINT NOT NULL UNIQUE CHECK (rank BETWEEN 1 AND 6),
  title VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_language_levels_updated_at
  BEFORE UPDATE ON public.language_levels
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.learning_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(64) NOT NULL UNIQUE,
  title VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  recommended_minutes_per_day SMALLINT NOT NULL DEFAULT 15 CHECK (recommended_minutes_per_day BETWEEN 5 AND 180),
  sort_order SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_learning_goals_updated_at
  BEFORE UPDATE ON public.learning_goals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(64) NOT NULL UNIQUE,
  title VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(32) NOT NULL CHECK (category IN ('streak', 'lessons', 'vocabulary', 'assessment', 'conversation')),
  threshold INTEGER NOT NULL CHECK (threshold >= 1),
  xp_reward INTEGER NOT NULL DEFAULT 25 CHECK (xp_reward >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_achievements_updated_at
  BEFORE UPDATE ON public.achievements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
