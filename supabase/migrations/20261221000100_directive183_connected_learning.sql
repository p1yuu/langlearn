-- Directive 183: authoritative mistake identity and connected learning plan metadata.
ALTER TABLE public.student_mistakes
  ADD COLUMN IF NOT EXISTS source_attempt_id UUID REFERENCES public.exercise_attempts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS error_identity VARCHAR(180) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS last_observed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS provider VARCHAR(80) NOT NULL DEFAULT 'deterministic',
  ADD COLUMN IF NOT EXISTS review_status VARCHAR(24) NOT NULL DEFAULT 'unreviewed';

CREATE UNIQUE INDEX IF NOT EXISTS idx_student_mistakes_attempt_identity
  ON public.student_mistakes(user_id, source_attempt_id, error_identity)
  WHERE source_attempt_id IS NOT NULL;

ALTER TABLE public.student_mistakes ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.user_study_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  objective TEXT NOT NULL,
  daily_minutes INTEGER NOT NULL CHECK (daily_minutes >= 0),
  study_days SMALLINT NOT NULL CHECK (study_days BETWEEN 0 AND 7),
  weeks SMALLINT NOT NULL CHECK (weeks >= 0),
  planned_minutes INTEGER NOT NULL CHECK (planned_minutes >= 0),
  completed_minutes INTEGER NOT NULL DEFAULT 0 CHECK (completed_minutes >= 0),
  plan_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, language_id)
);
ALTER TABLE public.user_study_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own study plans" ON public.user_study_plans;
CREATE POLICY "Users manage own study plans" ON public.user_study_plans FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
