-- Migration: 20261209000700_ai_tutor_subscriptions_quotas.sql
-- Purpose: AI conversations, messages, subscriptions, and rate-limit / usage quotas.

CREATE TABLE public.ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE RESTRICT,
  level_code VARCHAR(4) NOT NULL DEFAULT 'A1' REFERENCES public.language_levels(code),
  title VARCHAR(180) NOT NULL DEFAULT 'AI Tutor Session',
  mode VARCHAR(32) NOT NULL DEFAULT 'tutor'
    CHECK (mode IN ('tutor', 'grammar_help', 'conversation_practice')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_conversations_user_updated ON public.ai_conversations(user_id, updated_at DESC);

CREATE TRIGGER trg_ai_conversations_updated_at
  BEFORE UPDATE ON public.ai_conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role VARCHAR(16) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  structured_payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  provider VARCHAR(32) NOT NULL DEFAULT 'mock',
  model VARCHAR(80) NOT NULL DEFAULT 'mock-v1',
  tokens_used INTEGER NOT NULL DEFAULT 0 CHECK (tokens_used >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_messages_conv_created ON public.ai_messages(conversation_id, created_at ASC);

CREATE TRIGGER trg_ai_messages_updated_at
  BEFORE UPDATE ON public.ai_messages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_tier VARCHAR(24) NOT NULL DEFAULT 'free' CHECK (plan_tier IN ('free', 'pro', 'team')),
  status VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'trialing', 'canceled', 'expired')),
  current_period_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.usage_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  daily_ai_requests_limit INTEGER NOT NULL DEFAULT 30 CHECK (daily_ai_requests_limit >= 0),
  daily_ai_requests_used INTEGER NOT NULL DEFAULT 0 CHECK (daily_ai_requests_used >= 0),
  monthly_ai_tokens_limit INTEGER NOT NULL DEFAULT 150000 CHECK (monthly_ai_tokens_limit >= 0),
  monthly_ai_tokens_used INTEGER NOT NULL DEFAULT 0 CHECK (monthly_ai_tokens_used >= 0),
  window_reset_at TIMESTAMPTZ NOT NULL DEFAULT (DATE_TRUNC('day', NOW()) + INTERVAL '1 day'),
  last_request_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_usage_limits_updated_at
  BEFORE UPDATE ON public.usage_limits
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
