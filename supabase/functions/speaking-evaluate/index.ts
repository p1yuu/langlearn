import { z } from 'https://esm.sh/zod@3.24.2';
import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { enforceAiQuota, requireAuth } from '../_shared/auth.ts';
import { AiProviderError, estimateCostUsd, runValidatedAiTask } from '../_shared/ai-provider.ts';
import { SpeakingEvaluationSchema } from '../_shared/ai-schemas.ts';
import { syncRecommendationsServer, updateSkillMasteryServer } from '../_shared/learning-context.ts';
import { logError } from '../_shared/logger.ts';

const RequestSchema = z.object({
  languageCode: z.enum(['en', 'de', 'es', 'fr', 'tr']).default('en'),
  prompt: z.string().min(3).max(500),
  transcriptHint: z.string().min(1).max(2000).optional(),
  audioBase64: z.string().max(4_000_000).optional(),
});

interface SttResult {
  transcript: string;
  confidence: number;
  provider: string;
  phonemeAccuracySupported: boolean;
}

async function transcribeWithSttProvider(params: {
  languageCode: string;
  transcriptHint?: string;
  audioBase64?: string;
}): Promise<SttResult> {
  const sttMode = (Deno.env.get('STT_PROVIDER') ?? 'mock').toLowerCase();
  const openaiKey = Deno.env.get('OPENAI_API_KEY');

  if (sttMode === 'openai_whisper' && openaiKey && params.audioBase64) {
    const bytes = Uint8Array.from(atob(params.audioBase64), (c) => c.charCodeAt(0));
    const form = new FormData();
    form.append('file', new Blob([bytes], { type: 'audio/m4a' }), 'speech.m4a');
    form.append('model', 'whisper-1');
    form.append('language', params.languageCode);

    const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${openaiKey}` },
      body: form,
    });
    if (res.ok) {
      const data = await res.json();
      return {
        transcript: String(data?.text ?? params.transcriptHint ?? '').trim() || 'Empty audio',
        confidence: 0.9,
        provider: 'openai_whisper',
        phonemeAccuracySupported: false,
      };
    }
  }

  return {
    transcript: params.transcriptHint?.trim() || 'I practice speaking English every day to improve my fluency.',
    confidence: 0.92,
    provider: 'mock',
    phonemeAccuracySupported: false,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse('METHOD_NOT_ALLOWED', 'Only POST is supported.', 405);

  try {
    const auth = await requireAuth(req);
    if (auth instanceof Response) return auth;

    const body = await req.json().catch(() => null);
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('VALIDATION_ERROR', 'Invalid speaking payload.', 400, parsed.error.flatten());
    }

    const quota = await enforceAiQuota(auth.serviceClient, auth.user.id, 600);
    if (quota instanceof Response) return quota;

    const { data: lang } = await auth.serviceClient
      .from('languages')
      .select('id, code, name')
      .eq('code', parsed.data.languageCode)
      .single();
    if (!lang) return errorResponse('NOT_FOUND', 'Language not found.', 404);

    const stt = await transcribeWithSttProvider({
      languageCode: lang.code,
      transcriptHint: parsed.data.transcriptHint,
      audioBase64: parsed.data.audioBase64,
    });

    const aiResult = await runValidatedAiTask(SpeakingEvaluationSchema, {
      task: 'speaking_evaluate',
      systemPrompt: `You are a ${lang.name} speaking coach. Evaluate fluency, grammar, vocabulary usage, and provide a corrected sentence. Never claim phoneme-level accuracy when phonemeAccuracySupported=false.`,
      userPrompt: JSON.stringify({
        prompt: parsed.data.prompt,
        transcript: stt.transcript,
        transcriptionConfidence: stt.confidence,
        sttProvider: stt.provider,
        phonemeAccuracySupported: stt.phonemeAccuracySupported,
      }),
      payload: {
        prompt: parsed.data.prompt,
        transcript: stt.transcript,
        transcriptionConfidence: stt.confidence,
        sttProvider: stt.provider,
        phonemeAccuracySupported: stt.phonemeAccuracySupported,
      },
    });

    const ev = aiResult.data;
    const costUsd = estimateCostUsd(aiResult.model, aiResult.tokensUsed);

    const { data: sessionRow } = await auth.serviceClient
      .from('speaking_sessions')
      .insert({
        user_id: auth.user.id,
        language_id: lang.id,
        prompt: parsed.data.prompt,
        stt_provider: stt.provider,
        transcript: ev.transcript,
        transcription_confidence: ev.transcriptionConfidence,
        fluency_score: ev.scores.fluency,
        grammar_score: ev.scores.grammar,
        vocabulary_score: ev.scores.vocabulary,
        pronunciation_feedback: ev.pronunciationFeedback,
        corrected_sentence: ev.correctedSentence,
        phoneme_accuracy_supported: ev.phonemeAccuracySupported,
        feedback_json: ev,
      })
      .select('id')
      .single();

    const avgScore = Math.round((ev.scores.fluency + ev.scores.grammar + ev.scores.vocabulary) / 3);
    await Promise.all([
      updateSkillMasteryServer(auth.serviceClient, {
        userId: auth.user.id,
        languageId: lang.id,
        skillArea: 'speaking',
        objectiveKey: 'overall',
        score: avgScore,
        isCorrect: avgScore >= 65,
        difficulty: 3,
      }),
      auth.serviceClient.rpc('log_ai_cost', { p_user_id: auth.user.id, p_cost_usd: costUsd }),
    ]);

    await syncRecommendationsServer(auth.serviceClient, auth.user.id, lang.id);

    return jsonResponse({
      sessionId: sessionRow?.id,
      evaluation: ev,
      quota,
    });
  } catch (err) {
    logError('speaking_evaluate_error', err);
    if (err instanceof AiProviderError) {
      return errorResponse(err.code, err.message, err.code === 'RATE_LIMIT' ? 429 : 502);
    }
    return errorResponse('INTERNAL_ERROR', 'Unexpected error evaluating speaking.', 500);
  }
});
