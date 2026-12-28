import { z } from 'https://esm.sh/zod@3.24.2';
import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { enforceAiQuota, requireAuth } from '../_shared/auth.ts';
import { AiProviderError, estimateCostUsd, PROMPT_VERSIONS, runValidatedAiTask } from '../_shared/ai-provider.ts';
import { AiTutorReplySchema, TeachingModeSchema } from '../_shared/ai-schemas.ts';
import { buildCompactStudentContext } from '../_shared/learning-context.ts';
import { logError } from '../_shared/logger.ts';

const RequestSchema = z.object({
  conversationId: z.string().uuid().optional(),
  languageCode: z.enum(['en', 'de', 'es', 'fr', 'tr']).default('en'),
  learningField: z.enum(['general','business','medical','software','cybersecurity','legal','finance','tourism','aviation','engineering','academic','hospitality']).default('general'),
  mode: TeachingModeSchema.default('explain'),
  message: z.string().min(1).max(2000),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse('METHOD_NOT_ALLOWED', 'Only POST is supported.', 405);

  try {
    const auth = await requireAuth(req);
    if (auth instanceof Response) return auth;

    const body = await req.json().catch(() => null);
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('VALIDATION_ERROR', 'Invalid AI teacher request.', 400, parsed.error.flatten());
    }

    const quota = await enforceAiQuota(auth.serviceClient, auth.user.id, 700);
    if (quota instanceof Response) return quota;

    const { data: lang } = await auth.serviceClient
      .from('languages')
      .select('id, code, name')
      .eq('code', parsed.data.languageCode)
      .single();

    if (!lang) return errorResponse('NOT_FOUND', 'Language not found.', 404);

    // Compact authorized student context (never bloated raw history)
    const studentCtx = await buildCompactStudentContext(auth.serviceClient, auth.user.id, lang.id);
    const fieldLabel = parsed.data.learningField === 'general' ? 'General English' : `${parsed.data.learningField} English`;

    let conversationId = parsed.data.conversationId;
    let existingSummary = '';

    if (conversationId) {
      const { data: conv } = await auth.serviceClient
        .from('ai_conversations')
        .select('id, user_id, context_summary')
        .eq('id', conversationId)
        .single();
      if (!conv) return errorResponse('NOT_FOUND', 'Conversation not found.', 404);
      if (conv.user_id !== auth.user.id) return errorResponse('FORBIDDEN', 'Forbidden conversation.', 403);
      existingSummary = conv.context_summary ?? '';
    } else {
      const { data: newConv, error: convErr } = await auth.serviceClient
        .from('ai_conversations')
        .insert({
          user_id: auth.user.id,
          language_id: lang.id,
          level_code: studentCtx.currentLevel,
          title: parsed.data.message.slice(0, 60),
          mode: parsed.data.mode,
        })
        .select('id')
        .single();

      if (convErr || !newConv) return errorResponse('DB_ERROR', 'Could not create conversation.', 500);
      conversationId = newConv.id;
    }

    // Smallest sufficient recent window (last 6 messages + compact context_summary)
    const { data: history } = await auth.serviceClient
      .from('ai_messages')
      .select('role, content')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false })
      .limit(6);

    const orderedHistory = (history ?? []).reverse();

    await auth.serviceClient.from('ai_messages').insert({
      conversation_id: conversationId,
      user_id: auth.user.id,
      role: 'user',
      content: parsed.data.message,
    });

    const aiResult = await runValidatedAiTask(AiTutorReplySchema, {
      task: 'ai_tutor',
      systemPrompt: [
        `You are LangLearn AI Teacher 2.0 teaching ${lang.name}.`,
        `Student CEFR level: ${studentCtx.currentLevel} (verified: ${studentCtx.verifiedLevel ?? 'unverified'}).`,
        `Mode: ${parsed.data.mode}.`,
        `Learning pathway: ${fieldLabel}. Use terminology, examples, role-plays, and recommendations from this field while keeping explanations appropriate to the student's CEFR level.`,
        `Weak areas: ${JSON.stringify(studentCtx.weakAreas)}.`,
        `Recent mistakes: ${JSON.stringify(studentCtx.recentMistakes)}.`,
        studentCtx.prerequisiteGaps.length ? `Prerequisite gaps: ${JSON.stringify(studentCtx.prerequisiteGaps)}.` : '',
        studentCtx.recommendedNextLesson ? `Recommended next lesson: ${studentCtx.recommendedNextLesson.title} (${studentCtx.recommendedNextLesson.levelCode}).` : '',
        studentCtx.memorizationVsUnderstandingRisk ? 'ALERT: Student shows vocabulary memorization without contextual grammar/writing application. Test contextual understanding rather than rote recall.' : '',
        existingSummary ? `Conversation summary: ${existingSummary}` : '',
        'Adapt explanations to CEFR level. Do not teach concepts far beyond student readiness—bridge prerequisite gaps first. In practice/revision modes, provide a Socratic hint before revealing answers. For mistakes, return mistakeBreakdown with exactError, whyIncorrect, correctedVersion, underlyingRule, newExample, verificationQuestion. Stay strictly focused on language education.',
        'Return exactly one JSON object matching the response contract. reply must be a string. vocabularyHighlights must be an array of objects with term, meaning and example (use [] when empty). mistakeBreakdown must be one object with its named fields or null; never return an array or string for it. Use null for optional text fields when absent. Do not stringify nested objects or arrays.',
      ]
        .filter(Boolean)
        .join(' '),
      userPrompt: JSON.stringify({
        recentHistory: orderedHistory,
        message: parsed.data.message,
        learningField: parsed.data.learningField,
      }),
      payload: {
        languageCode: lang.code,
        languageName: lang.name,
        levelCode: studentCtx.currentLevel,
        mode: parsed.data.mode,
        weakAreas: studentCtx.weakAreas,
        recentMistakes: studentCtx.recentMistakes,
        prerequisiteGaps: studentCtx.prerequisiteGaps,
        recommendedNextLesson: studentCtx.recommendedNextLesson,
        memorizationVsUnderstandingRisk: studentCtx.memorizationVsUnderstandingRisk,
        message: parsed.data.message,
        learningField: parsed.data.learningField,
        history: orderedHistory,
      },
    });

    const costUsd = estimateCostUsd(aiResult.model, aiResult.tokensUsed);

    await Promise.all([
      auth.serviceClient.from('ai_messages').insert({
        conversation_id: conversationId,
        user_id: auth.user.id,
        role: 'assistant',
        content: aiResult.data.reply,
        structured_payload_json: aiResult.data,
        provider: aiResult.provider,
        model: aiResult.model,
        tokens_used: aiResult.tokensUsed,
        estimated_cost_usd: costUsd,
        prompt_version: PROMPT_VERSIONS.ai_tutor,
      }),
      auth.serviceClient
        .from('ai_conversations')
        .update({
          mode: parsed.data.mode,
          context_summary: aiResult.data.updatedContextSummary ?? existingSummary,
          last_summarized_at: new Date().toISOString(),
        })
        .eq('id', conversationId),
      auth.serviceClient.rpc('log_ai_cost', {
        p_user_id: auth.user.id,
        p_cost_usd: costUsd,
      }),
    ]);

    return jsonResponse({
      conversationId,
      reply: aiResult.data,
      studentContext: {
        level: studentCtx.currentLevel,
        weakAreasCount: studentCtx.weakAreas.length,
        dueVocabCount: studentCtx.dueVocabCount,
        recommendedNextLesson: studentCtx.recommendedNextLesson,
        memorizationVsUnderstandingRisk: studentCtx.memorizationVsUnderstandingRisk,
      },
      provider: aiResult.provider,
      quota,
    });
  } catch (err) {
    logError('ai_tutor_error', err);
    if (err instanceof AiProviderError) {
      return errorResponse(err.code, err.message, err.code === 'RATE_LIMIT' ? 429 : 502);
    }
    return errorResponse('INTERNAL_ERROR', 'Unexpected error in AI teacher.', 500);
  }
});
