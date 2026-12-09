import { z } from 'https://esm.sh/zod@3.24.2';
import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { enforceAiQuota, requireAuth } from '../_shared/auth.ts';
import { AiProviderError, estimateCostUsd, runValidatedAiTask } from '../_shared/ai-provider.ts';
import { WritingEvaluationSchema } from '../_shared/ai-schemas.ts';
import { buildCompactStudentContext, syncRecommendationsServer, updateSkillMasteryServer } from '../_shared/learning-context.ts';
import { logError } from '../_shared/logger.ts';

const RequestSchema = z.object({
  languageCode: z.enum(['en', 'de', 'es', 'fr', 'tr']).default('en'),
  taskType: z.enum(['short_message', 'paragraph', 'email', 'essay', 'description', 'opinion', 'academic']).default('paragraph'),
  prompt: z.string().min(5).max(500),
  submissionText: z.string().min(5).max(5000),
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
      return errorResponse('VALIDATION_ERROR', 'Invalid writing submission.', 400, parsed.error.flatten());
    }

    const quota = await enforceAiQuota(auth.serviceClient, auth.user.id, 900);
    if (quota instanceof Response) return quota;

    const { data: lang } = await auth.serviceClient
      .from('languages')
      .select('id, code, name')
      .eq('code', parsed.data.languageCode)
      .single();
    if (!lang) return errorResponse('NOT_FOUND', 'Language not found.', 404);

    const ctx = await buildCompactStudentContext(auth.serviceClient, auth.user.id, lang.id);
    const wordCount = parsed.data.submissionText.trim().split(/\s+/).filter(Boolean).length;

    const { data: subRow, error: subErr } = await auth.serviceClient
      .from('writing_submissions')
      .insert({
        user_id: auth.user.id,
        language_id: lang.id,
        task_type: parsed.data.taskType,
        prompt: parsed.data.prompt,
        submission_text: parsed.data.submissionText,
        word_count: wordCount,
      })
      .select('id')
      .single();

    if (subErr || !subRow) return errorResponse('DB_ERROR', 'Failed to store writing submission.', 500);

    const aiResult = await runValidatedAiTask(WritingEvaluationSchema, {
      task: 'writing_evaluate',
      systemPrompt: `You are a ${lang.name} Writing Intelligence evaluator. Evaluate grammar, vocabulary, sentence structure, coherence, clarity, naturalness, and task completion. Set isAutomatedEstimate=true.`,
      userPrompt: JSON.stringify({
        taskType: parsed.data.taskType,
        prompt: parsed.data.prompt,
        submissionText: parsed.data.submissionText,
        targetLevel: ctx.currentLevel,
      }),
      payload: {
        languageCode: lang.code,
        taskType: parsed.data.taskType,
        prompt: parsed.data.prompt,
        submissionText: parsed.data.submissionText,
        currentLevel: ctx.currentLevel,
      },
    });

    const ev = aiResult.data;
    const costUsd = estimateCostUsd(aiResult.model, aiResult.tokensUsed);

    await Promise.all([
      auth.serviceClient.from('writing_evaluations').insert({
        submission_id: subRow.id,
        user_id: auth.user.id,
        corrected_version: ev.correctedVersion,
        errors_json: ev.errors,
        suggestions_json: ev.suggestions,
        estimated_cefr: ev.estimatedCefr,
        overall_score: ev.scores.overall,
        grammar_score: ev.scores.grammar,
        vocabulary_score: ev.scores.vocabulary,
        coherence_score: ev.scores.coherence,
        task_completion_score: ev.scores.taskCompletion,
        follow_up_exercise_json: ev.followUpExercise,
        is_automated_estimate: true,
      }),
      updateSkillMasteryServer(auth.serviceClient, {
        userId: auth.user.id,
        languageId: lang.id,
        skillArea: 'writing',
        objectiveKey: 'overall',
        score: ev.scores.overall,
        isCorrect: ev.scores.overall >= 65,
        difficulty: 3,
      }),
      auth.serviceClient.rpc('log_ai_cost', { p_user_id: auth.user.id, p_cost_usd: costUsd }),
    ]);

    await syncRecommendationsServer(auth.serviceClient, auth.user.id, lang.id);

    return jsonResponse({
      submissionId: subRow.id,
      evaluation: ev,
      quota,
    });
  } catch (err) {
    logError('writing_evaluate_error', err);
    if (err instanceof AiProviderError) {
      return errorResponse(err.code, err.message, err.code === 'RATE_LIMIT' ? 429 : 502);
    }
    return errorResponse('INTERNAL_ERROR', 'Unexpected error evaluating writing.', 500);
  }
});
