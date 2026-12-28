import { z } from 'https://esm.sh/zod@3.24.2';
import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { enforceAiQuota, requireAuth } from '../_shared/auth.ts';
import { AiProviderError, estimateCostUsd, runValidatedAiTask } from '../_shared/ai-provider.ts';
import { AnswerEvaluationSchema } from '../_shared/ai-schemas.ts';
import { syncRecommendationsServer, updateSkillMasteryServer } from '../_shared/learning-context.ts';
import { logError } from '../_shared/logger.ts';

const RequestSchema = z.object({
  exerciseId: z.string().uuid(),
  userAnswer: z.string().min(1).max(2000),
});

const OBJECTIVE_TYPES = new Set([
  'multiple_choice',
  'fill_blank',
  'sentence_order',
  'word_ordering',
  'sentence_transformation',
  'error_correction',
  'vocabulary_recall',
  'contextual_vocabulary',
  'reading_comprehension',
  'listening_comprehension',
]);

function normalize(s: string) {
  return s.trim().toLowerCase().replace(/[.,!?;:"'()]/g, '').replace(/\s+/g, ' ');
}

function gradeDeterministic(exerciseType: string, userAnswer: string, correctAnswer: string, explanation: string) {
  const nu = normalize(userAnswer);
  const nc = normalize(correctAnswer);
  if (nu === nc && nu.length > 0) {
    return {
      isCorrect: true,
      score: 100,
      errorSeverity: 'none' as const,
      correctedAnswer: correctAnswer,
      explanation: explanation || 'Accurate response matching the target objective.',
      grammarNotes: [] as string[],
      weakTopicKey: null,
      weakTopicLabel: null,
      encouragement: 'Great work! Graded deterministically.',
    };
  }
  const close =
    exerciseType !== 'multiple_choice' &&
    exerciseType !== 'listening_comprehension' &&
    nu.length > 2 &&
    (nc.includes(nu) || nu.includes(nc));

  return {
    isCorrect: false,
    score: close ? 65 : 0,
    errorSeverity: close ? ('minor' as const) : ('major' as const),
    correctedAnswer: correctAnswer,
    explanation: explanation || `Expected "${correctAnswer}".`,
    grammarNotes: [`Target: ${correctAnswer}`],
    weakTopicKey: `${exerciseType}_accuracy`,
    weakTopicLabel: `${exerciseType.replace(/_/g, ' ')} accuracy`,
    encouragement: close ? 'Very close! Watch the exact form.' : 'Review the rule and try again.',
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
      return errorResponse('VALIDATION_ERROR', 'Valid exerciseId and userAnswer are required.', 400);
    }

    const { data: exercise, error: exErr } = await auth.serviceClient
      .from('exercises')
      .select(
        'id, lesson_id, skill_area, exercise_type, prompt, learning_objective, correct_answer, explanation, difficulty, lessons(user_id, language_id, level_code, is_catalog_template, is_published)'
      )
      .eq('id', parsed.data.exerciseId)
      .single();

    if (exErr || !exercise) return errorResponse('NOT_FOUND', 'Exercise not found.', 404);

    const lessonObj = Array.isArray(exercise.lessons) ? exercise.lessons[0] : exercise.lessons;
    const isAccessible =
      lessonObj &&
      (lessonObj.user_id === auth.user.id || (lessonObj.is_catalog_template === true && lessonObj.is_published === true));

    if (!isAccessible) {
      return errorResponse('FORBIDDEN', 'You do not have access to this exercise.', 403);
    }

    let evaluation;
    let gradedBy: 'deterministic' | 'ai' = 'deterministic';
    let quota: unknown = null;

    if (OBJECTIVE_TYPES.has(exercise.exercise_type)) {
      // Zero-LLM-cost deterministic grading for objective exercises
      evaluation = gradeDeterministic(
        exercise.exercise_type,
        parsed.data.userAnswer,
        exercise.correct_answer,
        exercise.explanation
      );
    } else {
      gradedBy = 'ai';
      const qRes = await enforceAiQuota(auth.serviceClient, auth.user.id, 400);
      if (qRes instanceof Response) return qRes;
      quota = qRes;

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
      evaluation = aiResult.data;

      const costUsd = estimateCostUsd(aiResult.model, aiResult.tokensUsed);
      if (costUsd > 0) {
        await auth.serviceClient.rpc('log_ai_cost', { p_user_id: auth.user.id, p_cost_usd: costUsd });
      }
    }

    const { data: attemptRow } = await auth.serviceClient.from('exercise_attempts').insert({
      user_id: auth.user.id,
      exercise_id: exercise.id,
      lesson_id: exercise.lesson_id,
      user_answer: parsed.data.userAnswer,
      is_correct: evaluation.isCorrect,
      error_severity: evaluation.errorSeverity,
      score: evaluation.score,
      ai_feedback_json: { ...evaluation, gradedBy },
    }).select('id').single();

    // Update deterministic skill_mastery (overall + objective)
    const masteryOverall = await updateSkillMasteryServer(auth.serviceClient, {
      userId: auth.user.id,
      languageId: lessonObj.language_id,
      skillArea: exercise.skill_area,
      objectiveKey: 'overall',
      score: evaluation.score,
      isCorrect: evaluation.isCorrect,
      difficulty: exercise.difficulty ?? 2,
    });

    await updateSkillMasteryServer(auth.serviceClient, {
      userId: auth.user.id,
      languageId: lessonObj.language_id,
      skillArea: exercise.skill_area,
      objectiveKey: exercise.learning_objective || 'overall',
      score: evaluation.score,
      isCorrect: evaluation.isCorrect,
      difficulty: exercise.difficulty ?? 2,
    });

    // Track weak areas & student_mistakes on failure, or resolve on success
    if (!evaluation.isCorrect) {
      const topicKey = evaluation.weakTopicKey || `${exercise.skill_area}_core`;
      const topicLabel = evaluation.weakTopicLabel || `${exercise.skill_area} accuracy`;

      const { data: existingWeak } = await auth.serviceClient
        .from('user_weak_areas')
        .select('id, mistake_count')
        .eq('user_id', auth.user.id)
        .eq('language_id', lessonObj.language_id)
        .eq('skill_area', exercise.skill_area)
        .eq('topic_key', topicKey)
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
          topic_key: topicKey,
          topic_label: topicLabel,
          mistake_count: 1,
        });
      }

      const errorIdentity = `${exercise.skill_area}:${topicKey}`;
      const { data: priorMistake } = await auth.serviceClient
        .from('student_mistakes')
        .select('id, occurrence_count')
        .eq('user_id', auth.user.id)
        .eq('error_identity', errorIdentity)
        .eq('source_attempt_id', attemptRow?.id ?? '00000000-0000-0000-0000-000000000000')
        .maybeSingle();
      if (priorMistake) {
        await auth.serviceClient.from('student_mistakes').update({ occurrence_count: priorMistake.occurrence_count + 1, last_observed_at: new Date().toISOString() }).eq('id', priorMistake.id);
      } else {
        await auth.serviceClient.from('student_mistakes').insert({
        user_id: auth.user.id,
        language_id: lessonObj.language_id,
        skill_area: exercise.skill_area,
        topic_key: topicKey,
        mistake_type: exercise.skill_area === 'vocabulary' ? 'vocabulary' : 'grammar',
        user_input: parsed.data.userAnswer,
        expected_output: evaluation.correctedAnswer,
        explanation: evaluation.explanation,
        source_attempt_id: attemptRow?.id ?? null,
        error_identity: errorIdentity,
        last_observed_at: new Date().toISOString(),
        provider: gradedBy,
        review_status: 'unreviewed',
        });
      }
    } else {
      await Promise.all([
        auth.serviceClient
          .from('user_weak_areas')
          .update({ resolved: true })
          .eq('user_id', auth.user.id)
          .eq('language_id', lessonObj.language_id)
          .eq('skill_area', exercise.skill_area)
          .eq('resolved', false),
        auth.serviceClient
          .from('student_mistakes')
          .update({ resolved: true })
          .eq('user_id', auth.user.id)
          .eq('language_id', lessonObj.language_id)
          .eq('skill_area', exercise.skill_area)
          .eq('resolved', false),
      ]);
    }

    // Refresh personalized learning recommendations
    await syncRecommendationsServer(auth.serviceClient, auth.user.id, lessonObj.language_id);

    return jsonResponse({
      evaluation,
      gradedBy,
      mastery: masteryOverall,
      quota,
    });
  } catch (err) {
    logError('answer_evaluate_error', err);
    if (err instanceof AiProviderError) {
      return errorResponse(err.code, err.message, err.code === 'RATE_LIMIT' ? 429 : 502);
    }
    return errorResponse('INTERNAL_ERROR', 'Unexpected error evaluating answer.', 500);
  }
});
