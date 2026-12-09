-- Migration: 20261209000300_user_profiles_and_preferences.sql
-- Purpose: User profiles, language-specific learning profiles, streaks, and unlocked achievements.

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name VARCHAR(120) NOT NULL DEFAULT '',
  interface_language_code VARCHAR(10) NOT NULL DEFAULT 'en' REFERENCES public.languages(code),
  avatar_key VARCHAR(64) DEFAULT 'lyra',
  theme_preference VARCHAR(16) NOT NULL DEFAULT 'system' CHECK (theme_preference IN ('light', 'dark', 'system')),
  daily_goal_minutes SMALLINT NOT NULL DEFAULT 15 CHECK (daily_goal_minutes BETWEEN 5 AND 180),
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.user_language_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE RESTRICT,
  goal_id UUID REFERENCES public.learning_goals(id) ON DELETE SET NULL,
  estimated_level_code VARCHAR(4) NOT NULL DEFAULT 'A1' REFERENCES public.language_levels(code),
  verified_level_code VARCHAR(4) REFERENCES public.language_levels(code),
  current_level_code VARCHAR(4) NOT NULL DEFAULT 'A1' REFERENCES public.language_levels(code),
  difficulty_offset SMALLINT NOT NULL DEFAULT 0 CHECK (difficulty_offset BETWEEN -2 AND 2),
  daily_target_minutes SMALLINT NOT NULL DEFAULT 15 CHECK (daily_target_minutes BETWEEN 5 AND 180),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, language_id)
);

CREATE INDEX idx_user_language_profiles_user_active ON public.user_language_profiles(user_id, is_active);

CREATE TRIGGER trg_user_language_profiles_updated_at
  BEFORE UPDATE ON public.user_language_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.learning_streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  last_activity_date DATE,
  total_xp INTEGER NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
  total_lessons_completed INTEGER NOT NULL DEFAULT 0 CHECK (total_lessons_completed >= 0),
  total_minutes_practiced INTEGER NOT NULL DEFAULT 0 CHECK (total_minutes_practiced >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_learning_streaks_updated_at
  BEFORE UPDATE ON public.learning_streaks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, achievement_id)
);

CREATE INDEX idx_user_achievements_user_id ON public.user_achievements(user_id);

CREATE TRIGGER trg_user_achievements_updated_at
  BEFORE UPDATE ON public.user_achievements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
