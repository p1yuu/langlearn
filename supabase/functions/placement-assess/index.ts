import { z } from 'https://esm.sh/zod@3.24.2';
import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { enforceAiQuota, requireAuth } from '../_shared/auth.ts';
import { AiProviderError, runValidatedAiTask } from '../_shared/ai-provider.ts';
import { PlacementAssessmentResultSchema } from '../_shared/ai-schemas.ts';
import { logError } from '../_shared/logger.ts';

const RequestSchema = z.object({
  languageCode: z.enum(['en', 'de', 'es', 'fr', 'tr']),
  answers: z
    .array(
      z.object({
        questionId: z.string().uuid(),
        userResponse: z.string().min(1).max(2000),
      })
    )
    .min(1)
    .max(20),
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
      return errorResponse('VALIDATION_ERROR', 'Invalid placement assessment payload.', 400, parsed.error.flatten());
    }

    const quota = await enforceAiQuota(auth.serviceClient, auth.user.id, 600);
    if (quota instanceof Response) return quota;

    const { data: lang, error: langErr } = await auth.serviceClient
      .from('languages')
      .select('id, code, name')
      .eq('code', parsed.data.languageCode)
      .single();

    if (langErr || !lang) return errorResponse('NOT_FOUND', 'Language not found.', 404);

    const questionIds = parsed.data.answers.map((a) => a.questionId);
    const { data: questions, error: qErr } = await auth.serviceClient
      .from('placement_questions')
      .select('id, level_code, skill_area, question_type, prompt, correct_answer, rubric')
      .in('id', questionIds);

    if (qErr || !questions?.length) {
      return errorResponse('NOT_FOUND', 'Placement questions not found.', 404);
    }

    const qMap = new Map(questions.map((q) => [q.id, q]));
    const enrichedAnswers = parsed.data.answers
      .map((a) => {
        const q = qMap.get(a.questionId);
        if (!q) return null;
        return {
          questionId: q.id,
          levelCode: q.level_code,
          skillArea: q.skill_area,
          questionType: q.question_type,
          prompt: q.prompt,
          correctAnswer: q.correct_answer,
          rubric: q.rubric,
          userResponse: a.userResponse,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (!enrichedAnswers.length) {
      return errorResponse('VALIDATION_ERROR', 'No matching placement questions found.', 400);
    }

    const aiResult = await runValidatedAiTask(PlacementAssessmentResultSchema, {
      task: 'placement_assess',
      systemPrompt:
        'You are a CEFR language assessment specialist. Evaluate grammar, vocabulary, reading, and writing from A1 to C2. Distinguish estimatedLevel from verifiedLevel.',
      userPrompt: JSON.stringify({ language: lang.name, answers: enrichedAnswers }),
      payload: { languageCode: lang.code, languageName: lang.name, answers: enrichedAnswers },
    });

    // A short five-question assessment provides an estimate, not independently
    // validated CEFR proficiency. Preserve raw performance and observed skills,
    // but never persist or present the model output as a verified level.
    const assessment = {
      ...aiResult.data,
      verifiedLevel: null,
      summary: `Preliminary ${aiResult.data.estimatedLevel} estimate from this short assessment (${aiResult.data.overallScore}% raw score). Continue learning to refine your level.`,
    };

    // Create placement_tests record
    const { data: testRow, error: testErr } = await auth.serviceClient
      .from('placement_tests')
      .insert({
        user_id: auth.user.id,
        language_id: lang.id,
        status: 'completed',
        estimated_level_code: assessment.estimatedLevel,
        verified_level_code: null,
        overall_score: assessment.overallScore,
        grammar_score: assessment.skillScores.grammar,
        vocabulary_score: assessment.skillScores.vocabulary,
        reading_score: assessment.skillScores.reading,
        writing_score: assessment.skillScores.writing,
        summary_json: {
          strengths: assessment.strengths,
          weaknesses: assessment.weaknesses,
          summary: assessment.summary,
          recommendedDailyMinutes: assessment.recommendedDailyMinutes,
        },
        completed_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (testErr || !testRow) {
      return errorResponse('DB_ERROR', 'Failed to save placement test.', 500);
    }

    const evalByQuestion = new Map((assessment.questionEvaluations ?? []).map((e) => [e.questionId, e]));
    const answerRows = enrichedAnswers.map((a) => {
      const ev = evalByQuestion.get(a.questionId);
      return {
        test_id: testRow.id,
        question_id: a.questionId,
        user_id: auth.user.id,
        user_response: a.userResponse,
        is_correct: ev?.isCorrect ?? false,
        score: ev?.score ?? 0,
        ai_feedback_json: { feedback: ev?.feedback ?? '' },
      };
    });

    await auth.serviceClient.from('placement_answers').insert(answerRows);

    // Update user_language_profiles with verified level
    await auth.serviceClient.from('user_language_profiles').upsert(
      {
        user_id: auth.user.id,
        language_id: lang.id,
        estimated_level_code: assessment.estimatedLevel,
        verified_level_code: null,
        current_level_code: assessment.estimatedLevel,
        daily_target_minutes: assessment.recommendedDailyMinutes,
        is_active: true,
      },
      { onConflict: 'user_id,language_id' }
    );

    return jsonResponse({
      testId: testRow.id,
      assessment,
      quota,
    });
  } catch (err) {
    logError('placement_assess_error', err);
    if (err instanceof AiProviderError) {
      return errorResponse(err.code, err.message, err.code === 'RATE_LIMIT' ? 429 : 502);
    }
    return errorResponse('INTERNAL_ERROR', 'Unexpected error during placement assessment.', 500);
  }
});
