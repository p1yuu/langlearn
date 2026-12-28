-- Cycle 003: privacy-conscious, idempotent product activation milestones.
-- No device fingerprint, IP address, raw message, or external analytics provider is stored.
CREATE TABLE IF NOT EXISTS public.activation_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_name VARCHAR(64) NOT NULL CHECK (event_name IN (
    'registration_completed', 'placement_completed', 'learning_path_created',
    'first_lesson_completed', 'first_vocabulary_review', 'first_ai_tutor_interaction',
    'first_speech_exercise', 'premium_screen_viewed', 'synthetic_subscription_activated'
  )),
  event_key VARCHAR(180) NOT NULL,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, event_name, event_key)
);
CREATE INDEX IF NOT EXISTS idx_activation_events_user_time ON public.activation_events(user_id, occurred_at DESC);
ALTER TABLE public.activation_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read own activation events" ON public.activation_events;
CREATE POLICY "Users read own activation events" ON public.activation_events FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.record_activation_event(p_event_name TEXT, p_event_key TEXT DEFAULT 'milestone', p_metadata JSONB DEFAULT '{}'::jsonb)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inserted_count INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  IF p_event_name IS NULL OR p_event_key IS NULL OR length(p_event_key) > 180 THEN RAISE EXCEPTION 'invalid_event'; END IF;
  INSERT INTO public.activation_events(user_id, event_name, event_key, metadata_json)
  VALUES (auth.uid(), p_event_name, p_event_key, COALESCE(p_metadata, '{}'::jsonb))
  ON CONFLICT (user_id, event_name, event_key) DO NOTHING;
  GET DIAGNOSTICS inserted_count = ROW_COUNT;
  RETURN inserted_count = 1;
END;
$$;
REVOKE ALL ON FUNCTION public.record_activation_event(TEXT, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_activation_event(TEXT, TEXT, JSONB) TO authenticated;
