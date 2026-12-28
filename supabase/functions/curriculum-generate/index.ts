import { z } from 'https://esm.sh/zod@3.24.2';
import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { enforceAiQuota, requireAuth } from '../_shared/auth.ts';
import { AiProviderError, runValidatedAiTask } from '../_shared/ai-provider.ts';
import { GeneratedCurriculumSchema } from '../_shared/ai-schemas.ts';
import { logError } from '../_shared/logger.ts';

const RequestSchema = z.object({
  languageCode: z.enum(['en', 'de', 'es', 'fr', 'tr']),
  goalSlug: z.string().min(2).max(64).optional(),
  currentLevel: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']).optional(),
  dailyMinutes: z.number().int().min(5).max(120).optional(),
  learningField: z.enum(['general','business','medical','software','cybersecurity','legal','finance','tourism','aviation','engineering','academic','hospitality']).optional(),
  weaknesses: z.array(z.string()).max(6).optional(),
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
      return errorResponse('VALIDATION_ERROR', 'Invalid curriculum request.', 400, parsed.error.flatten());
    }

    const quota = await enforceAiQuota(auth.serviceClient, auth.user.id, 800);
    if (quota instanceof Response) return quota;

    const { data: lang } = await auth.serviceClient
      .from('languages')
      .select('id, code, name')
      .eq('code', parsed.data.languageCode)
      .single();

    if (!lang) return errorResponse('NOT_FOUND', 'Language not found.', 404);

    let goalTitle = 'Daily Conversation';
    if (parsed.data.goalSlug) {
      const { data: goal } = await auth.serviceClient
        .from('learning_goals')
        .select('title')
        .eq('slug', parsed.data.goalSlug)
        .maybeSingle();
      if (goal?.title) goalTitle = goal.title;
    }

    const { data: langProfile } = await auth.serviceClient
      .from('user_language_profiles')
      .select('current_level_code, daily_target_minutes, learning_field_code')
      .eq('user_id', auth.user.id)
      .eq('language_id', lang.id)
      .maybeSingle();

    const currentLevel = parsed.data.currentLevel ?? langProfile?.current_level_code ?? 'A1';
    const dailyMinutes = parsed.data.dailyMinutes ?? langProfile?.daily_target_minutes ?? 15;
    const learningField = parsed.data.learningField ?? langProfile?.learning_field_code ?? 'general';

    const { data: weakRows } = await auth.serviceClient
      .from('user_weak_areas')
      .select('topic_label')
      .eq('user_id', auth.user.id)
      .eq('language_id', lang.id)
      .eq('resolved', false)
      .order('mistake_count', { ascending: false })
      .limit(4);

    const weaknesses =
      parsed.data.weaknesses?.length
        ? parsed.data.weaknesses
        : (weakRows ?? []).map((w) => w.topic_label);

    const aiResult = await runValidatedAiTask(GeneratedCurriculumSchema, {
      task: 'curriculum_generate',
      systemPrompt:
        'You are an expert language curriculum designer. Generate a structured CEFR-aligned learning path with modules and lessons.',
      userPrompt: JSON.stringify({
        language: lang.name,
        currentLevel,
        goalTitle,
        dailyMinutes,
        learningField,
        weaknesses,
      }),
      payload: {
        languageCode: lang.code,
        languageName: lang.name,
        currentLevel,
        goalTitle,
        dailyMinutes,
        learningField,
        weaknesses,
      },
    });

    const curriculum = aiResult.data;

    // Deactivate previous active paths for this user + language
    await auth.serviceClient
      .from('learning_paths')
      .update({ is_active: false })
      .eq('user_id', auth.user.id)
      .eq('language_id', lang.id);

    const { data: pathRow, error: pathErr } = await auth.serviceClient
      .from('learning_paths')
      .insert({
        user_id: auth.user.id,
        language_id: lang.id,
        target_level_code: curriculum.targetLevel,
        title: curriculum.pathTitle,
        description: curriculum.pathDescription,
        focus_areas_json: curriculum.focusAreas,
        generated_by_ai: true,
        is_active: true,
      })
      .select('*')
      .single();

    if (pathErr || !pathRow) {
      return errorResponse('DB_ERROR', 'Failed to persist learning path.', 500);
    }

    const createdModules = [];
    for (let mIdx = 0; mIdx < curriculum.modules.length; mIdx++) {
      const mod = curriculum.modules[mIdx];
      const { data: modRow, error: modErr } = await auth.serviceClient
        .from('learning_modules')
        .insert({
          path_id: pathRow.id,
          user_id: auth.user.id,
          level_code: mod.levelCode,
          title: mod.title,
          objective: mod.objective,
          order_index: mIdx,
          status: mIdx === 0 ? 'available' : 'locked',
        })
        .select('*')
        .single();

      if (modErr || !modRow) continue;

      const lessonInserts = mod.lessons.map((l, lIdx) => ({
        module_id: modRow.id,
        user_id: auth.user.id,
        language_id: lang.id,
        level_code: mod.levelCode,
        lesson_type: l.lessonType,
        title: l.title,
        objective: l.objective,
        estimated_minutes: l.estimatedMinutes,
        order_index: lIdx,
        is_ai_generated: true,
          learning_field_code: learningField,
      }));

      const { data: lessonRows } = await auth.serviceClient
        .from('lessons')
        .insert(lessonInserts)
        .select('*');

      createdModules.push({ ...modRow, lessons: lessonRows ?? [] });
    }

    return jsonResponse({
      path: pathRow,
      modules: createdModules,
      quota,
    });
  } catch (err) {
    logError('curriculum_generate_error', err);
    if (err instanceof AiProviderError) {
      return errorResponse(err.code, err.message, err.code === 'RATE_LIMIT' ? 429 : 502);
    }
    return errorResponse('INTERNAL_ERROR', 'Unexpected error generating curriculum.', 500);
  }
});
