import { z } from 'https://esm.sh/zod@3.24.2';
import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { enforceAiQuota, requireAuth } from '../_shared/auth.ts';
import { AiProviderError, runValidatedAiTask } from '../_shared/ai-provider.ts';
import { GeneratedLessonPayloadSchema } from '../_shared/ai-schemas.ts';
import { logError } from '../_shared/logger.ts';

const RequestSchema = z.object({
  lessonId: z.string().uuid(),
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
      return errorResponse('VALIDATION_ERROR', 'Valid lessonId is required.', 400);
    }

    const { data: lesson, error: lessonErr } = await auth.serviceClient
      .from('lessons')
      .select('id, user_id, language_id, level_code, lesson_type, title, objective, learning_field_code, is_catalog_template, is_published, languages(code, name)')
      .eq('id', parsed.data.lessonId)
      .single();

    if (lessonErr || !lesson) {
      return errorResponse('NOT_FOUND', 'Lesson not found.', 404);
    }
    const isAccessible =
      lesson.user_id === auth.user.id || (lesson.is_catalog_template === true && lesson.is_published === true);
    if (!isAccessible) {
      return errorResponse('FORBIDDEN', 'You do not own this lesson.', 403);
    }

    // Check if lesson content & exercises already exist (strip correct_answer for client safety)
    const [{ data: existingContents }, { data: existingExercises }] = await Promise.all([
      auth.serviceClient.from('lesson_content').select('*').eq('lesson_id', lesson.id).order('order_index'),
      auth.serviceClient
        .from('exercises')
        .select('id, lesson_id, skill_area, exercise_type, prompt, instruction, learning_objective, cefr_level, difficulty, order_index, exercise_options(id, exercise_id, option_text, order_index)')
        .eq('lesson_id', lesson.id)
        .order('order_index'),
    ]);

    const hasContents = Boolean(existingContents?.length);
    const hasExercises = Boolean(existingExercises?.length);

    if (hasContents && hasExercises) {
      return jsonResponse({
        lesson,
        contents: existingContents,
        exercises: existingExercises,
        cached: true,
      });
    }

    const quota = await enforceAiQuota(auth.serviceClient, auth.user.id, 900);
    if (quota instanceof Response) return quota;

    const langObj = Array.isArray(lesson.languages) ? lesson.languages[0] : lesson.languages;
    const languageCode = langObj?.code ?? 'en';
    const languageName = langObj?.name ?? 'English';

    const aiResult = await runValidatedAiTask(GeneratedLessonPayloadSchema, {
      task: 'lesson_generate',
      systemPrompt:
        'You are a language teacher creating structured CEFR-aligned lessons with clear explanations, reading/listening scripts, and diverse interactive exercises.',
      userPrompt: JSON.stringify({
        languageName,
        levelCode: lesson.level_code,
        lessonType: lesson.lesson_type,
        lessonTitle: lesson.title,
        lessonObjective: lesson.objective,
        learningField: lesson.learning_field_code ?? 'general',
      }),
      payload: {
        languageCode,
        languageName,
        levelCode: lesson.level_code,
        lessonType: lesson.lesson_type,
        lessonTitle: lesson.title,
        lessonObjective: lesson.objective,
        learningField: lesson.learning_field_code ?? 'general',
      },
    });

    const generated = aiResult.data;

    const insertedContents = hasContents
      ? existingContents
      : (await auth.serviceClient
        .from('lesson_content')
        .insert(generated.contents.map((c, idx) => ({
          lesson_id: lesson.id,
          content_type: c.contentType,
          title: c.title,
          body: c.body,
          translation: c.translation ?? null,
          order_index: idx,
        })))
        .select('*')).data;

    const insertedExercises = hasExercises ? existingExercises : [];
    if (!hasExercises) for (let idx = 0; idx < generated.exercises.length; idx++) {
      const ex = generated.exercises[idx];
      const { data: exRow } = await auth.serviceClient
        .from('exercises')
        .insert({
          lesson_id: lesson.id,
          skill_area: ex.skillArea,
          exercise_type: ex.exerciseType,
          prompt: ex.prompt,
          instruction: ex.instruction,
          learning_objective: ex.learningObjective,
          correct_answer: ex.correctAnswer,
          explanation: ex.explanation,
          difficulty: ex.difficulty,
          order_index: idx,
        })
        .select('*')
        .single();

      if (!exRow) continue;

      let options: unknown[] = [];
      if (ex.options?.length) {
        const optInserts = ex.options.map((optText, oIdx) => ({
          exercise_id: exRow.id,
          option_text: optText,
          is_correct: optText.trim().toLowerCase() === ex.correctAnswer.trim().toLowerCase(),
          order_index: oIdx,
        }));
        const { data: optRows } = await auth.serviceClient
          .from('exercise_options')
          .insert(optInserts)
          .select('*');
        options = optRows ?? [];
      }

      insertedExercises.push({ ...exRow, exercise_options: options });
    }

    // Save extracted vocabulary into catalog + user_vocabulary
    if (generated.vocabulary?.length) {
      for (const v of generated.vocabulary) {
        const { data: vocabRow } = await auth.serviceClient
          .from('vocabulary')
          .upsert(
            {
              language_id: lesson.language_id,
              level_code: lesson.level_code,
              term: v.term,
              translation_en: v.translationEn,
              part_of_speech: v.partOfSpeech,
              example_sentence: v.exampleSentence,
              example_translation: v.exampleTranslation,
            },
            { onConflict: 'language_id,term' }
          )
          .select('id')
          .single();

        if (vocabRow) {
          await auth.serviceClient
            .from('user_vocabulary')
            .upsert(
              { user_id: auth.user.id, vocabulary_id: vocabRow.id },
              { onConflict: 'user_id,vocabulary_id', ignoreDuplicates: true }
            );
        }
      }
    }

    return jsonResponse({
      lesson,
      contents: insertedContents ?? [],
      exercises: insertedExercises,
      cached: false,
      quota,
    });
  } catch (err) {
    logError('lesson_generate_error', err);
    if (err instanceof AiProviderError) {
      return errorResponse(err.code, err.message, err.code === 'RATE_LIMIT' ? 429 : 502);
    }
    return errorResponse('INTERNAL_ERROR', 'Unexpected error generating lesson.', 500);
  }
});
