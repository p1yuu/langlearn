import { z } from 'https://esm.sh/zod@3.24.2';
import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { enforceAiQuota, requireAuth } from '../_shared/auth.ts';
import { AiProviderError, estimateCostUsd, PROMPT_VERSIONS, runValidatedAiTask } from '../_shared/ai-provider.ts';
import { OnboardingConversationSchema, OnboardingProfileSchema } from '../_shared/ai-schemas.ts';
import { logError } from '../_shared/logger.ts';

const RequestSchema = z.object({
  sessionId: z.string().uuid().optional(),
  message: z.string().min(1).max(2000).optional(),
  confirm: z.boolean().optional(),
  nativeLanguage: z.enum(['en', 'de', 'es', 'fr', 'tr']).default('en'),
});

const emptyProfile = {
  nativeLanguage: 'en',
  targetLanguage: 'en',
  estimatedLevel: 'A1' as const,
  objective: null,
  professionalDomain: null,
  interestDomains: [],
  dailyMinutes: null,
  skillPriorities: {},
  strengths: [],
  weaknesses: [],
  learningHistory: '',
  targetDate: null,
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse('METHOD_NOT_ALLOWED', 'Only POST is supported.', 405);

  try {
    const auth = await requireAuth(req);
    if (auth instanceof Response) return auth;
    const parsed = RequestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return errorResponse('VALIDATION_ERROR', 'Invalid onboarding request.', 400, parsed.error.flatten());

    const { data: existing } = await auth.serviceClient
      .from('learner_onboarding_sessions')
      .select('id, status, profile_json')
      .eq('user_id', auth.user.id)
      .maybeSingle();

    let sessionId = parsed.data.sessionId ?? existing?.id;
    if (sessionId && existing && existing.id !== sessionId) return errorResponse('FORBIDDEN', 'Forbidden onboarding session.', 403);
    if (!sessionId) {
      const { data: created, error } = await auth.serviceClient
        .from('learner_onboarding_sessions')
        .insert({ user_id: auth.user.id, profile_json: emptyProfile })
        .select('id')
        .single();
      if (error || !created) return errorResponse('DB_ERROR', 'Could not create onboarding session.', 500);
      sessionId = created.id;
    }

    const current = OnboardingProfileSchema.parse({
      ...emptyProfile,
      ...(existing?.profile_json ?? {}),
      nativeLanguage: existing?.profile_json?.nativeLanguage ?? parsed.data.nativeLanguage,
    });

    if (parsed.data.confirm) {
      const hasCompleteProfile = Boolean(
        current.objective
        && current.professionalDomain
        && current.dailyMinutes
        && Object.keys(current.skillPriorities).length > 0,
      );
      if (!hasCompleteProfile) {
        return errorResponse('PROFILE_INCOMPLETE', 'Complete the onboarding questions before confirming your profile.', 409);
      }
      const { data: language } = await auth.serviceClient.from('languages').select('id, code').eq('code', current.targetLanguage).maybeSingle();
      if (!language) return errorResponse('NOT_FOUND', 'Target language is not available.', 404);
      const { error: profileError } = await auth.serviceClient.from('learner_profiles').upsert({
        user_id: auth.user.id,
        onboarding_session_id: sessionId,
        native_language_code: current.nativeLanguage,
        target_language_code: current.targetLanguage,
        estimated_level_code: current.estimatedLevel,
        learning_objectives: current.objective ? [current.objective] : [],
        professional_domain: current.professionalDomain ?? '',
        interest_domains: current.interestDomains,
        daily_time_budget: current.dailyMinutes ?? 15,
        skill_priorities: current.skillPriorities,
        strengths: current.strengths,
        weaknesses: current.weaknesses,
        learning_history: current.learningHistory,
        target_date: current.targetDate,
        recommended_curriculum: { reason: 'Generated from conversational onboarding', field: current.professionalDomain ?? 'general' },
        status: 'confirmed',
      }, { onConflict: 'user_id' });
      if (profileError) return errorResponse('DB_ERROR', 'Could not save learner profile.', 500);
      await auth.serviceClient.from('learner_onboarding_sessions').update({ status: 'confirmed', profile_json: current }).eq('id', sessionId);
      await auth.serviceClient.from('profiles').update({ daily_goal_minutes: current.dailyMinutes ?? 15 }).eq('id', auth.user.id);
      return jsonResponse({ sessionId, confirmed: true, profile: current });
    }

    const message = parsed.data.message ?? '';
    const quota = await enforceAiQuota(auth.serviceClient, auth.user.id, 220, 'onboarding');
    if (quota instanceof Response) return quota;

    const { data: history } = await auth.serviceClient
      .from('learner_onboarding_messages')
      .select('role, content')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false })
      .limit(10);
    const orderedHistory = (history ?? []).reverse();

    const aiResult = await runValidatedAiTask(OnboardingConversationSchema, {
      task: 'onboarding_conversation',
      systemPrompt: [
        'You are Lango, a warm but concise language-learning coach.',
        'Conduct onboarding conversationally, asking one question at a time and never repeating a fact already present in the profile.',
        'The user interface language is the native language. English is the target language unless the user clearly requests another supported target.',
        'Extract only evidence-supported facts. Never invent a CEFR level; keep estimatedLevel A1 until a later placement assessment verifies it.',
        'Return exactly the requested JSON object. profile must include nativeLanguage, targetLanguage, estimatedLevel, objective, professionalDomain, interestDomains, dailyMinutes, skillPriorities, strengths, weaknesses, learningHistory, targetDate.',
      ].join(' '),
      userPrompt: JSON.stringify({ nativeLanguage: parsed.data.nativeLanguage, currentProfile: current, history: orderedHistory, message }),
      payload: { message, profile: current, history: orderedHistory, nativeLanguage: parsed.data.nativeLanguage },
    });

    const nextProfile = OnboardingProfileSchema.parse({ ...current, ...aiResult.data.profile, nativeLanguage: current.nativeLanguage || parsed.data.nativeLanguage, targetLanguage: 'en', estimatedLevel: 'A1' });
    await Promise.all([
      auth.serviceClient.from('learner_onboarding_messages').insert({ session_id: sessionId, user_id: auth.user.id, role: 'user', content: message }),
      auth.serviceClient.from('learner_onboarding_messages').insert({ session_id: sessionId, user_id: auth.user.id, role: 'assistant', content: aiResult.data.reply, structured_payload_json: aiResult.data, provider: aiResult.provider, model: aiResult.model }),
      auth.serviceClient.from('learner_onboarding_sessions').update({ status: aiResult.data.isComplete ? 'ready' : 'active', profile_json: nextProfile }).eq('id', sessionId),
      auth.serviceClient.rpc('log_ai_cost', { p_user_id: auth.user.id, p_cost_usd: estimateCostUsd(aiResult.model, aiResult.tokensUsed) }),
    ]);
    return jsonResponse({ sessionId, reply: aiResult.data.reply, nextQuestion: aiResult.data.nextQuestion, isComplete: aiResult.data.isComplete, summary: aiResult.data.summary, profile: nextProfile, provider: aiResult.provider, quota, promptVersion: PROMPT_VERSIONS.onboarding_conversation });
  } catch (err) {
    logError('onboarding_chat_error', err);
    if (err instanceof AiProviderError) return errorResponse(err.code, err.message, err.code === 'RATE_LIMIT' ? 429 : 502);
    return errorResponse('INTERNAL_ERROR', 'Unexpected onboarding error.', 500);
  }
});
