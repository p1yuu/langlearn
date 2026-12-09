import { z } from 'https://esm.sh/zod@3.24.2';
import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { requireAuth } from '../_shared/auth.ts';
import { syncRecommendationsServer, updateSkillMasteryServer } from '../_shared/learning-context.ts';

const ReviewPostSchema = z.object({
  vocabularyId: z.string().uuid(),
  rating: z.number().int().min(1).max(4),
  mode: z.enum(['recognition', 'recall', 'contextual', 'sentence_construction']).default('recognition'),
  userResponse: z.string().max(500).optional(),
});

const INITIAL_STABILITY: Record<number, number> = { 1: 0.25, 2: 0.8, 3: 2.0, 4: 4.5 };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const auth = await requireAuth(req);
  if (auth instanceof Response) return auth;

  if (req.method === 'GET') {
    const url = new URL(req.url);
    const languageCode = url.searchParams.get('languageCode') ?? 'en';
    const { data: lang } = await auth.serviceClient
      .from('languages')
      .select('id')
      .eq('code', languageCode)
      .maybeSingle();

    if (!lang) return errorResponse('NOT_FOUND', 'Language not found.', 404);

    // Ensure starter vocabulary for this language is enrolled if user has none yet
    const { data: existingUserVocab } = await auth.serviceClient
      .from('user_vocabulary')
      .select('id')
      .eq('user_id', auth.user.id)
      .limit(1);

    if (!existingUserVocab?.length) {
      const { data: catalogVocab } = await auth.serviceClient
        .from('vocabulary')
        .select('id')
        .eq('language_id', lang.id)
        .limit(10);

      if (catalogVocab?.length) {
        await auth.serviceClient.from('user_vocabulary').upsert(
          catalogVocab.map((v) => ({ user_id: auth.user.id, vocabulary_id: v.id })),
          { onConflict: 'user_id,vocabulary_id', ignoreDuplicates: true }
        );
      }
    }

    const { data: cards, error } = await auth.serviceClient
      .from('user_vocabulary')
      .select('*, vocabulary!inner(*)')
      .eq('user_id', auth.user.id)
      .eq('vocabulary.language_id', lang.id)
      .order('next_review_at', { ascending: true })
      .limit(20);

    if (error) return errorResponse('DB_ERROR', error.message, 500);
    return jsonResponse({ cards: cards ?? [] });
  }

  if (req.method !== 'POST') return errorResponse('METHOD_NOT_ALLOWED', 'Only GET/POST supported.', 405);

  const body = await req.json().catch(() => null);
  const parsed = ReviewPostSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', 'Invalid vocabulary review payload.', 400);
  }

  const { data: vocab } = await auth.serviceClient
    .from('vocabulary')
    .select('id, language_id, term, difficulty')
    .eq('id', parsed.data.vocabularyId)
    .single();
  if (!vocab) return errorResponse('NOT_FOUND', 'Vocabulary item not found.', 404);

  const { data: uv } = await auth.serviceClient
    .from('user_vocabulary')
    .select('*')
    .eq('user_id', auth.user.id)
    .eq('vocabulary_id', vocab.id)
    .maybeSingle();

  const prevState = uv?.srs_state ?? 'new';
  let stability = Number(uv?.stability ?? 1.0);
  let difficultyFactor = Number(uv?.difficulty_factor ?? 5.0);
  let reps = Number(uv?.reps ?? 0);
  let lapses = Number(uv?.lapses ?? 0);
  const isActiveRecall = parsed.data.mode === 'recall' || parsed.data.mode === 'sentence_construction';
  const isSuccess = parsed.data.rating >= 2;
  const activeRecallPassed = Boolean(uv?.active_recall_passed) || (isActiveRecall && parsed.data.rating >= 3);

  difficultyFactor = Number(Math.max(1, Math.min(10, difficultyFactor - (parsed.data.rating - 3) * 0.45)).toFixed(3));

  let newState: string;
  if (!isSuccess) {
    lapses += 1;
    reps = 0;
    stability = Math.max(0.25, Number((stability * 0.35).toFixed(3)));
    newState = (uv?.reps ?? 0) > 0 ? 'forgotten' : 'learning';
  } else {
    reps += 1;
    if ((uv?.reps ?? 0) === 0) {
      stability = INITIAL_STABILITY[parsed.data.rating];
    } else {
      const mult = parsed.data.rating === 2 ? 1.2 : parsed.data.rating === 3 ? 1.85 : 2.5;
      const scale = Math.max(0.75, 1.3 - difficultyFactor * 0.05);
      stability = Number(Math.min(180, stability * mult * scale).toFixed(3));
    }
    newState = stability >= 14 && activeRecallPassed && reps >= 3 ? 'mature' : reps >= 2 && stability >= 2 ? 'review' : 'learning';
  }

  const nextReviewAt = new Date(Date.now() + Math.max(0.25, stability) * 86_400_000).toISOString();
  const rawMastery = Math.min(100, Math.round((Math.log2(stability + 1) / Math.log2(21)) * 85 + (activeRecallPassed ? 15 : 0)));
  const masteryScore = activeRecallPassed ? rawMastery : Math.min(70, rawMastery);

  await auth.serviceClient.from('user_vocabulary').upsert(
    {
      user_id: auth.user.id,
      vocabulary_id: vocab.id,
      mastery_score: masteryScore,
      times_reviewed: Number(uv?.times_reviewed ?? 0) + 1,
      times_correct: Number(uv?.times_correct ?? 0) + (isSuccess ? 1 : 0),
      srs_state: newState,
      stability,
      difficulty_factor: difficultyFactor,
      reps,
      lapses,
      last_rating: parsed.data.rating,
      active_recall_passed: activeRecallPassed,
      next_review_at: nextReviewAt,
      last_reviewed_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,vocabulary_id' }
  );

  await auth.serviceClient.from('vocabulary_review_history').insert({
    user_id: auth.user.id,
    vocabulary_id: vocab.id,
    rating: parsed.data.rating,
    review_type: parsed.data.mode,
    is_correct: isSuccess,
    previous_state: prevState,
    new_state: newState,
  });

  await updateSkillMasteryServer(auth.serviceClient, {
    userId: auth.user.id,
    languageId: vocab.language_id,
    skillArea: 'vocabulary',
    objectiveKey: 'overall',
    score: isSuccess ? (parsed.data.rating >= 3 ? 90 : 70) : 20,
    isCorrect: isSuccess,
    difficulty: vocab.difficulty ?? 2,
  });

  await syncRecommendationsServer(auth.serviceClient, auth.user.id, vocab.language_id);

  return jsonResponse({
    vocabularyId: vocab.id,
    previousState: prevState,
    newState,
    masteryScore,
    stabilityDays: stability,
    nextReviewAt,
    activeRecallPassed,
  });
});
