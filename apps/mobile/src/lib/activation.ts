import { supabase } from './supabase';

export type ActivationEventName =
  | 'registration_completed' | 'placement_completed' | 'learning_path_created'
  | 'first_lesson_completed' | 'first_vocabulary_review' | 'first_ai_tutor_interaction'
  | 'first_speech_exercise' | 'premium_screen_viewed' | 'synthetic_subscription_activated';

/** Best-effort milestone tracking: learning must not fail because analytics is unavailable. */
export async function trackActivationEvent(eventName: ActivationEventName, eventKey = 'milestone', metadata: Record<string, unknown> = {}): Promise<boolean> {
  const { data, error } = await supabase.rpc('record_activation_event', { p_event_name: eventName, p_event_key: eventKey, p_metadata: metadata });
  if (error) return false;
  return data === true;
}
