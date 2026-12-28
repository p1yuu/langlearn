-- Cycle 001 operational controls: distributed AI limits, synthetic subscription events,
-- and privacy/account lifecycle primitives. Provider activation is intentionally absent.

CREATE TABLE IF NOT EXISTS public.ai_rate_limit_windows (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  endpoint VARCHAR(80) NOT NULL,
  window_started_at TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, endpoint, window_started_at)
);
CREATE INDEX IF NOT EXISTS idx_ai_rate_limit_windows_cleanup ON public.ai_rate_limit_windows (window_started_at);
ALTER TABLE public.ai_rate_limit_windows ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.consume_ai_rate_limit(p_user_id UUID, p_endpoint TEXT DEFAULT 'ai', p_limit INTEGER DEFAULT 20, p_window_seconds INTEGER DEFAULT 60)
RETURNS TABLE (allowed BOOLEAN, remaining_requests INTEGER, reset_at TIMESTAMPTZ)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_limit INTEGER := LEAST(120, GREATEST(1, p_limit));
  v_window INTEGER := LEAST(3600, GREATEST(1, p_window_seconds));
  v_start TIMESTAMPTZ := to_timestamp(floor(extract(epoch FROM NOW()) / v_window) * v_window);
  v_count INTEGER;
BEGIN
  INSERT INTO public.ai_rate_limit_windows(user_id, endpoint, window_started_at, request_count)
  VALUES (p_user_id, left(COALESCE(NULLIF(p_endpoint, ''), 'ai'), 80), v_start, 1)
  ON CONFLICT (user_id, endpoint, window_started_at) DO UPDATE
    SET request_count = public.ai_rate_limit_windows.request_count + 1, updated_at = NOW()
    WHERE public.ai_rate_limit_windows.request_count < v_limit
  RETURNING request_count INTO v_count;
  IF v_count IS NULL THEN
    RETURN QUERY SELECT FALSE, 0, v_start + make_interval(secs => v_window); RETURN;
  END IF;
  RETURN QUERY SELECT TRUE, GREATEST(0, v_limit - v_count), v_start + make_interval(secs => v_window);
END; $$;
REVOKE ALL ON FUNCTION public.consume_ai_rate_limit(UUID, TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_rate_limit(UUID, TEXT, INTEGER, INTEGER) TO service_role;

CREATE OR REPLACE FUNCTION public.cleanup_ai_rate_limit_windows(p_before TIMESTAMPTZ DEFAULT NOW() - INTERVAL '2 hours')
RETURNS INTEGER LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  WITH deleted AS (DELETE FROM public.ai_rate_limit_windows WHERE window_started_at < p_before RETURNING 1)
  SELECT count(*)::INTEGER FROM deleted;
$$;
REVOKE ALL ON FUNCTION public.cleanup_ai_rate_limit_windows(TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_ai_rate_limit_windows(TIMESTAMPTZ) TO service_role;

CREATE TABLE IF NOT EXISTS public.subscription_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), provider_event_id VARCHAR(180) NOT NULL UNIQUE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  event_type VARCHAR(32) NOT NULL CHECK (event_type IN ('activation','renewal','expiration','cancellation','payment_failed')),
  effective_at TIMESTAMPTZ NOT NULL, payload_json JSONB NOT NULL DEFAULT '{}'::JSONB,
  accepted BOOLEAN NOT NULL DEFAULT FALSE, rejection_reason TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.subscription_events ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.apply_synthetic_subscription_event(p_provider_event_id TEXT, p_user_id UUID, p_event_type TEXT, p_effective_at TIMESTAMPTZ, p_payload JSONB DEFAULT '{}'::JSONB, p_signature_valid BOOLEAN DEFAULT FALSE)
RETURNS TABLE (accepted BOOLEAN, duplicate BOOLEAN, status TEXT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_existing UUID; v_status TEXT;
BEGIN
  SELECT id INTO v_existing FROM public.subscription_events WHERE provider_event_id = p_provider_event_id;
  IF v_existing IS NOT NULL THEN RETURN QUERY SELECT TRUE, TRUE, 'duplicate'; RETURN; END IF;
  IF NOT p_signature_valid THEN
    INSERT INTO public.subscription_events(provider_event_id,user_id,event_type,effective_at,payload_json,rejection_reason) VALUES (p_provider_event_id,p_user_id,p_event_type,p_effective_at,p_payload,'invalid_signature');
    RETURN QUERY SELECT FALSE, FALSE, 'invalid_signature'; RETURN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN
    INSERT INTO public.subscription_events(provider_event_id,user_id,event_type,effective_at,payload_json,rejection_reason) VALUES (p_provider_event_id,p_user_id,p_event_type,p_effective_at,p_payload,'unknown_user');
    RETURN QUERY SELECT FALSE, FALSE, 'unknown_user'; RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM public.subscription_events se WHERE se.user_id = p_user_id AND se.accepted AND se.effective_at > p_effective_at) THEN
    INSERT INTO public.subscription_events(provider_event_id,user_id,event_type,effective_at,payload_json,rejection_reason)
    VALUES (p_provider_event_id,p_user_id,p_event_type,p_effective_at,p_payload,'out_of_order');
    RETURN QUERY SELECT FALSE, FALSE, 'out_of_order'; RETURN;
  END IF;
  v_status := CASE p_event_type WHEN 'activation' THEN 'active' WHEN 'renewal' THEN 'active' WHEN 'expiration' THEN 'expired' WHEN 'cancellation' THEN 'canceled' WHEN 'payment_failed' THEN 'canceled' ELSE NULL END;
  IF v_status IS NULL THEN RETURN QUERY SELECT FALSE, FALSE, 'invalid_event_type'; RETURN; END IF;
  INSERT INTO public.subscription_events(provider_event_id,user_id,event_type,effective_at,payload_json,accepted) VALUES (p_provider_event_id,p_user_id,p_event_type,p_effective_at,p_payload,TRUE);
  UPDATE public.subscriptions SET status = v_status, updated_at = NOW() WHERE user_id = p_user_id;
  RETURN QUERY SELECT TRUE, FALSE, v_status;
END; $$;
REVOKE ALL ON FUNCTION public.apply_synthetic_subscription_event(TEXT, UUID, TEXT, TIMESTAMPTZ, JSONB, BOOLEAN) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_synthetic_subscription_event(TEXT, UUID, TEXT, TIMESTAMPTZ, JSONB, BOOLEAN) TO service_role;

CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), confirmed_at TIMESTAMPTZ,
  status VARCHAR(24) NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','confirmed','completed','blocked'))
);
ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own deletion requests" ON public.account_deletion_requests FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users request own deletion" ON public.account_deletion_requests FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE OR REPLACE FUNCTION public.request_account_deletion(p_confirmation TEXT) RETURNS UUID LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE v_id UUID; v_auth_time BIGINT; BEGIN
  IF p_confirmation <> 'DELETE MY ACCOUNT' THEN RAISE EXCEPTION 'Explicit confirmation required'; END IF;
  v_auth_time := COALESCE(NULLIF(auth.jwt() ->> 'auth_time', '')::BIGINT, NULLIF(auth.jwt() ->> 'iat', '')::BIGINT);
  IF v_auth_time IS NULL OR NOW() - TO_TIMESTAMP(v_auth_time) > INTERVAL '15 minutes' THEN
    RAISE EXCEPTION 'Recent authentication required';
  END IF;
  INSERT INTO public.account_deletion_requests(user_id, confirmed_at) VALUES (auth.uid(), NOW()) RETURNING id INTO v_id;
  RETURN v_id;
END; $$;
GRANT EXECUTE ON FUNCTION public.request_account_deletion(TEXT) TO authenticated;
CREATE OR REPLACE FUNCTION public.export_my_account_data() RETURNS JSONB LANGUAGE sql SECURITY INVOKER SET search_path = public AS $$
SELECT jsonb_build_object('profile',(SELECT to_jsonb(p) FROM public.profiles p WHERE p.id=auth.uid()),'language_profiles',COALESCE((SELECT jsonb_agg(to_jsonb(x)) FROM public.user_language_profiles x WHERE x.user_id=auth.uid()),'[]'::jsonb),'progress',COALESCE((SELECT jsonb_agg(to_jsonb(x)) FROM public.user_lesson_progress x WHERE x.user_id=auth.uid()),'[]'::jsonb),'vocabulary',COALESCE((SELECT jsonb_agg(to_jsonb(x)) FROM public.user_vocabulary x WHERE x.user_id=auth.uid()),'[]'::jsonb),'conversations',COALESCE((SELECT jsonb_agg(to_jsonb(x)) FROM public.ai_conversations x WHERE x.user_id=auth.uid()),'[]'::jsonb)); $$;
GRANT EXECUTE ON FUNCTION public.export_my_account_data() TO authenticated;

CREATE OR REPLACE FUNCTION public.cancel_account_deletion(p_request_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  UPDATE public.account_deletion_requests SET status = 'blocked'
  WHERE id = p_request_id AND user_id = auth.uid() AND status = 'requested';
  RETURN FOUND;
END; $$;
GRANT EXECUTE ON FUNCTION public.cancel_account_deletion(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.execute_synthetic_account_deletion(p_user_id UUID, p_request_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.account_deletion_requests SET status = 'completed', confirmed_at = NOW()
  WHERE id = p_request_id AND user_id = p_user_id AND status = 'requested';
  IF NOT FOUND THEN RETURN FALSE; END IF;
  DELETE FROM public.profiles WHERE id = p_user_id;
  RETURN TRUE;
END; $$;
REVOKE ALL ON FUNCTION public.execute_synthetic_account_deletion(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.execute_synthetic_account_deletion(UUID, UUID) TO service_role;
