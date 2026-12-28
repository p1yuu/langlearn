-- Directive 012: conversational onboarding and persistent learner profile.
-- The profile is separate from auth/preferences so it can evolve without
-- changing the existing onboarding contract or leaking private learner data.

CREATE TABLE IF NOT EXISTS public.learner_onboarding_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  status VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ready', 'confirmed')),
  profile_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.learner_onboarding_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.learner_onboarding_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role VARCHAR(16) NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 4000),
  structured_payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  provider VARCHAR(32) NOT NULL DEFAULT 'mock',
  model VARCHAR(80) NOT NULL DEFAULT 'mock-v1',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learner_onboarding_messages_session
  ON public.learner_onboarding_messages(session_id, created_at ASC);

CREATE TABLE IF NOT EXISTS public.learner_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  onboarding_session_id UUID REFERENCES public.learner_onboarding_sessions(id) ON DELETE SET NULL,
  native_language_code VARCHAR(10) NOT NULL DEFAULT 'en' REFERENCES public.languages(code),
  target_language_code VARCHAR(10) NOT NULL DEFAULT 'en' REFERENCES public.languages(code),
  estimated_level_code VARCHAR(4) NOT NULL DEFAULT 'A1' REFERENCES public.language_levels(code),
  learning_objectives TEXT[] NOT NULL DEFAULT '{}',
  professional_domain VARCHAR(80) NOT NULL DEFAULT '',
  interest_domains TEXT[] NOT NULL DEFAULT '{}',
  daily_time_budget SMALLINT NOT NULL DEFAULT 15 CHECK (daily_time_budget BETWEEN 5 AND 180),
  skill_priorities JSONB NOT NULL DEFAULT '{"speaking": 1, "listening": 1, "reading": 1, "writing": 1}'::jsonb,
  strengths TEXT[] NOT NULL DEFAULT '{}',
  weaknesses TEXT[] NOT NULL DEFAULT '{}',
  learning_history TEXT NOT NULL DEFAULT '',
  target_date DATE,
  recommended_curriculum JSONB NOT NULL DEFAULT '{}'::jsonb,
  status VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'confirmed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_learner_onboarding_sessions_updated_at
  BEFORE UPDATE ON public.learner_onboarding_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_learner_profiles_updated_at
  BEFORE UPDATE ON public.learner_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.learner_onboarding_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learner_onboarding_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learner_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own onboarding sessions" ON public.learner_onboarding_sessions;
CREATE POLICY "Users manage own onboarding sessions" ON public.learner_onboarding_sessions
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users manage own onboarding messages" ON public.learner_onboarding_messages;
CREATE POLICY "Users manage own onboarding messages" ON public.learner_onboarding_messages
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users manage own learner profile" ON public.learner_profiles;
CREATE POLICY "Users manage own learner profile" ON public.learner_profiles
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
