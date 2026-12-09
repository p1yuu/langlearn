import { z } from 'https://esm.sh/zod@3.24.2';
import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { enforceAiQuota, requireAuth } from '../_shared/auth.ts';
import { AiProviderError, runValidatedAiTask } from '../_shared/ai-provider.ts';
import { AnswerEvaluationSchema } from '../_shared/ai-schemas.ts';
import { logError } from '../_shared/logger.ts';

const RequestSchema = z.object({
  exerciseId: z.string().uuid(),
  userAnswer: z.string().min(1).max(2000),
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
      return errorResponse('VALIDATION_ERROR', 'Valid exerciseId and userAnswer are required.', 400);
    }

    const { data: exercise, error: exErr } = await auth.serviceClient
      .from('exercises')
      .select('id, lesson_id, skill_area, exercise_type, prompt, learning_objective, correct_answer, lessons(user_id, language_id, level_code)')
      .eq('id', parsed.data.exerciseId)
      .single();

    if (exErr || !exercise) return errorResponse('NOT_FOUND', 'Exercise not found.', 404);

    const lessonObj = Array.isArray(exercise.lessons) ? exercise.lessons[0] : exercise.lessons;
    if (!lessonObj || lessonObj.user_id !== auth.user.id) {
      return errorResponse('FORBIDDEN', 'You do not own this exercise.', 403);
    }

    const quota = await enforceAiQuota(auth.serviceClient, auth.user.id, 400);
    if (quota instanceof Response) return quota;

    const aiResult = await runValidatedAiTask(AnswerEvaluationSchema, {
      task: 'answer_evaluate',
      systemPrompt:
        'You are a precise language teacher. Evaluate the learner answer against the explicit learningObjective, distinguish minor errors from major misunderstandings, and return structured JSON feedback.',
      userPrompt: JSON.stringify({
        skillArea: exercise.skill_area,
        exerciseType: exercise.exercise_type,
        prompt: exercise.prompt,
        learningObjective: exercise.learning_objective,
        expectedAnswer: exercise.correct_answer,
        userAnswer: parsed.data.userAnswer,
        levelCode: lessonObj.level_code,
      }),
      payload: {
        skillArea: exercise.skill_area,
        exerciseType: exercise.exercise_type,
        prompt: exercise.prompt,
        learningObjective: exercise.learning_objective,
        correctAnswer: exercise.correct_answer,
        userAnswer: parsed.data.userAnswer,
      },
    });

    const evaluation = aiResult.data;

    await auth.serviceClient.from('exercise_attempts').insert({
      user_id: auth.user.id,
      exercise_id: exercise.id,
      lesson_id: exercise.lesson_id,
      user_answer: parsed.data.userAnswer,
      is_correct: evaluation.isCorrect,
      error_severity: evaluation.errorSeverity,
      score: evaluation.score,
      ai_feedback_json: evaluation,
    });

    // Adaptive learning: track weak areas on mistakes, or mark resolved on mastery
    if (!evaluation.isCorrect && evaluation.weakTopicKey && evaluation.weakTopicLabel) {
      const { data: existingWeak } = await auth.serviceClient
        .from('user_weak_areas')
        .select('id, mistake_count')
        .eq('user_id', auth.user.id)
        .eq('language_id', lessonObj.language_id)
        .eq('skill_area', exercise.skill_area)
        .eq('topic_key', evaluation.weakTopicKey)
        .maybeSingle();

      if (existingWeak) {
        await auth.serviceClient
          .from('user_weak_areas')
          .update({
            mistake_count: existingWeak.mistake_count + 1,
            last_mistake_at: new Date().toISOString(),
            resolved: false,
          })
          .eq('id', existingWeak.id);
      } else {
        await auth.serviceClient.from('user_weak_areas').insert({
          user_id: auth.user.id,
          language_id: lessonObj.language_id,
          skill_area: exercise.skill_area,
          topic_key: evaluation.weakTopicKey,
          topic_label: evaluation.weakTopicLabel,
          mistake_count: 1,
        });
      }
    } else if (evaluation.isCorrect) {
      await auth.serviceClient
        .from('user_weak_areas')
        .update({ resolved: true })
        .eq('user_id', auth.user.id)
        .eq('language_id', lessonObj.language_id)
        .eq('skill_area', exercise.skill_area)
        .eq('resolved', false);
    }

    return jsonResponse({ evaluation, quota });
  } catch (err) {
    logError('answer_evaluate_error', err);
    if (err instanceof AiProviderError) {
      return errorResponse(err.code, err.message, err.code === 'RATE_LIMIT' ? 429 : 502);
    }
    return errorResponse('INTERNAL_ERROR', 'Unexpected error evaluating answer.', 500);
  }
});
