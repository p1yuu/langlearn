import { z } from 'https://esm.sh/zod@3.24.2';
import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { enforceAiQuota, requireAuth } from '../_shared/auth.ts';
import { AiProviderError, runValidatedAiTask } from '../_shared/ai-provider.ts';
import { AiTutorReplySchema } from '../_shared/ai-schemas.ts';
import { logError } from '../_shared/logger.ts';

const RequestSchema = z.object({
  conversationId: z.string().uuid().optional(),
  languageCode: z.enum(['en', 'de', 'es', 'fr', 'tr']).default('en'),
  mode: z.enum(['tutor', 'grammar_help', 'conversation_practice']).default('tutor'),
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
      return errorResponse('VALIDATION_ERROR', 'Invalid AI tutor request.', 400, parsed.error.flatten());
    }

    const quota = await enforceAiQuota(auth.serviceClient, auth.user.id, 700);
    if (quota instanceof Response) return quota;

    const { data: lang } = await auth.serviceClient
      .from('languages')
      .select('id, code, name')
      .eq('code', parsed.data.languageCode)
      .single();

    if (!lang) return errorResponse('NOT_FOUND', 'Language not found.', 404);

    const { data: langProfile } = await auth.serviceClient
      .from('user_language_profiles')
      .select('current_level_code')
      .eq('user_id', auth.user.id)
      .eq('language_id', lang.id)
      .maybeSingle();

    const levelCode = langProfile?.current_level_code ?? 'A1';
    let conversationId = parsed.data.conversationId;

    if (conversationId) {
      const { data: conv } = await auth.serviceClient
        .from('ai_conversations')
        .select('id, user_id')
        .eq('id', conversationId)
        .single();
      if (!conv) return errorResponse('NOT_FOUND', 'Conversation not found.', 404);
      if (conv.user_id !== auth.user.id) return errorResponse('FORBIDDEN', 'Forbidden conversation.', 403);
    } else {
      const { data: newConv, error: convErr } = await auth.serviceClient
        .from('ai_conversations')
        .insert({
          user_id: auth.user.id,
          language_id: lang.id,
          level_code: levelCode,
          title: parsed.data.message.slice(0, 60),
          mode: parsed.data.mode,
        })
        .select('id')
        .single();

      if (convErr || !newConv) return errorResponse('DB_ERROR', 'Could not create conversation.', 500);
      conversationId = newConv.id;
    }

    // Fetch recent history for context
    const { data: history } = await auth.serviceClient
      .from('ai_messages')
      .select('role, content')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .limit(12);

    await auth.serviceClient.from('ai_messages').insert({
      conversation_id: conversationId,
      user_id: auth.user.id,
      role: 'user',
      content: parsed.data.message,
    });

    const aiResult = await runValidatedAiTask(AiTutorReplySchema, {
      task: 'ai_tutor',
      systemPrompt: `You are a patient, encouraging ${lang.name} AI language tutor. Adapt vocabulary and grammar explanations to CEFR ${levelCode}. Mode: ${parsed.data.mode}.`,
      userPrompt: JSON.stringify({
        history: history ?? [],
        message: parsed.data.message,
      }),
      payload: {
        languageCode: lang.code,
        languageName: lang.name,
        levelCode,
        mode: parsed.data.mode,
        message: parsed.data.message,
        history: history ?? [],
      },
    });

    await auth.serviceClient.from('ai_messages').insert({
      conversation_id: conversationId,
      user_id: auth.user.id,
      role: 'assistant',
      content: aiResult.data.reply,
      structured_payload_json: aiResult.data,
      provider: aiResult.provider,
      model: aiResult.model,
      tokens_used: aiResult.tokensUsed,
    });

    return jsonResponse({
      conversationId,
      reply: aiResult.data,
      provider: aiResult.provider,
      quota,
    });
  } catch (err) {
    logError('ai_tutor_error', err);
    if (err instanceof AiProviderError) {
      return errorResponse(err.code, err.message, err.code === 'RATE_LIMIT' ? 429 : 502);
    }
    return errorResponse('INTERNAL_ERROR', 'Unexpected error in AI tutor.', 500);
  }
});
