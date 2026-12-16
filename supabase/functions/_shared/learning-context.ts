import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

export interface CompactStudentContext {
  currentLevel: string;
  verifiedLevel: string | null;
  goalSlug: string | null;
  activePathTitle: string | null;
  completedLessonsCount: number;
  weakAreas: { skill: string; topic: string; mistakes: number }[];
  recentMistakes: { topic: string; userInput: string; expected: string }[];
  skillMastery: { skill: string; score: number; difficulty: number }[];
  dueVocabCount: number;
  prerequisiteGaps: { lessonTitle: string; levelCode: string }[];
  recommendedNextLesson: { id: string; title: string; levelCode: string } | null;
  memorizationVsUnderstandingRisk: boolean;
}

export async function buildCompactStudentContext(
  serviceClient: SupabaseClient,
  userId: string,
  languageId: string
): Promise<CompactStudentContext> {
  const [
    { data: langProf },
    { data: pathRow },
    { data: completedRows },
    { data: weakRows },
    { data: mistakeRows },
    { data: masteryRows },
    { count: dueCount },
    { data: catalogLessons },
    { data: prereqs },
  ] = await Promise.all([
    serviceClient
      .from('user_language_profiles')
      .select('current_level_code, verified_level_code, learning_goals(slug)')
      .eq('user_id', userId)
      .eq('language_id', languageId)
      .maybeSingle(),
    serviceClient
      .from('learning_paths')
      .select('title')
      .eq('user_id', userId)
      .eq('language_id', languageId)
      .eq('is_active', true)
      .maybeSingle(),
    serviceClient
      .from('user_lesson_progress')
      .select('lesson_id, status, score')
      .eq('user_id', userId)
      .eq('status', 'completed'),
    serviceClient
      .from('user_weak_areas')
      .select('skill_area, topic_label, mistake_count')
      .eq('user_id', userId)
      .eq('language_id', languageId)
      .eq('resolved', false)
      .order('mistake_count', { ascending: false })
      .limit(4),
    serviceClient
      .from('student_mistakes')
      .select('topic_key, user_input, expected_output')
      .eq('user_id', userId)
      .eq('language_id', languageId)
      .eq('resolved', false)
      .order('created_at', { ascending: false })
      .limit(3),
    serviceClient
      .from('skill_mastery')
      .select('skill_area, mastery_score, difficulty_level')
      .eq('user_id', userId)
      .eq('language_id', languageId)
      .eq('objective_key', 'overall'),
    serviceClient
      .from('user_vocabulary')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .lte('next_review_at', new Date().toISOString()),
    serviceClient
      .from('lessons')
      .select('id, title, level_code, min_pass_score')
      .eq('language_id', languageId)
      .eq('is_catalog_template', true)
      .eq('is_published', true)
      .order('order_index', { ascending: true }),
    serviceClient.from('lesson_prerequisites').select('lesson_id, prerequisite_lesson_id'),
  ]);

  const goalObj = Array.isArray(langProf?.learning_goals)
    ? langProf.learning_goals[0]
    : langProf?.learning_goals;

  const passedIds = new Set(
    (completedRows ?? [])
      .filter((r) => Number(r.score ?? 0) >= 70)
      .map((r) => r.lesson_id)
  );
  const prereqMap = new Map<string, string[]>();
  for (const pr of prereqs ?? []) {
    const arr = prereqMap.get(pr.lesson_id) ?? [];
    arr.push(pr.prerequisite_lesson_id);
    prereqMap.set(pr.lesson_id, arr);
  }

  const lessonById = new Map((catalogLessons ?? []).map((l) => [l.id, l]));
  const prerequisiteGaps: { lessonTitle: string; levelCode: string }[] = [];
  let recommendedNextLesson: { id: string; title: string; levelCode: string } | null = null;

  for (const l of catalogLessons ?? []) {
    if (passedIds.has(l.id)) continue;
    const reqs = prereqMap.get(l.id) ?? [];
    const missingReqs = reqs.filter((id) => !passedIds.has(id));
    if (missingReqs.length === 0 && !recommendedNextLesson) {
      recommendedNextLesson = { id: l.id, title: l.title, levelCode: l.level_code };
    }
    for (const mId of missingReqs) {
      const mLesson = lessonById.get(mId);
      if (mLesson && prerequisiteGaps.length < 3) {
        prerequisiteGaps.push({ lessonTitle: mLesson.title, levelCode: mLesson.level_code });
      }
    }
  }

  const skillMastery = (masteryRows ?? []).map((s) => ({
    skill: s.skill_area,
    score: Number(s.mastery_score),
    difficulty: s.difficulty_level,
  }));
  const vocabScore = skillMastery.find((s) => s.skill === 'vocabulary')?.score ?? 0;
  const grammarScore = skillMastery.find((s) => s.skill === 'grammar')?.score ?? 0;
  const writingScore = skillMastery.find((s) => s.skill === 'writing')?.score ?? 0;
  const memorizationVsUnderstandingRisk = vocabScore >= 65 && (grammarScore < 50 || (writingScore > 0 && writingScore < 50));

  return {
    currentLevel: langProf?.current_level_code ?? 'A1',
    verifiedLevel: langProf?.verified_level_code ?? null,
    goalSlug: goalObj?.slug ?? null,
    activePathTitle: pathRow?.title ?? null,
    completedLessonsCount: completedRows?.length ?? 0,
    weakAreas: (weakRows ?? []).map((w) => ({
      skill: w.skill_area,
      topic: w.topic_label,
      mistakes: w.mistake_count,
    })),
    recentMistakes: (mistakeRows ?? []).map((m) => ({
      topic: m.topic_key,
      userInput: m.user_input,
      expected: m.expected_output,
    })),
    skillMastery,
    dueVocabCount: dueCount ?? 0,
    prerequisiteGaps,
    recommendedNextLesson,
    memorizationVsUnderstandingRisk,
  };
}

export async function updateSkillMasteryServer(
  serviceClient: SupabaseClient,
  params: {
    userId: string;
    languageId: string;
    skillArea: string;
    objectiveKey?: string;
    score: number;
    isCorrect: boolean;
    difficulty: number;
  }
) {
  const objectiveKey = params.objectiveKey || 'overall';
  const { data: existing } = await serviceClient
    .from('skill_mastery')
    .select('*')
    .eq('user_id', params.userId)
    .eq('language_id', params.languageId)
    .eq('skill_area', params.skillArea)
    .eq('objective_key', objectiveKey)
    .maybeSingle();

  const attemptsCount = Number(existing?.attempts_count ?? 0) + 1;
  const prevHist = Number(existing?.historical_score ?? 0);
  const prevRecent = Number(existing?.recent_score ?? 0);
  const prevAcc = Number(existing?.accuracy_rate ?? 0);
  const prevDiff = Number(existing?.difficulty_level ?? params.difficulty ?? 2);
  const prevSucc = Number(existing?.consecutive_successes ?? 0);
  const prevFail = Number(existing?.consecutive_failures ?? 0);

  const historicalScore =
    attemptsCount === 1
      ? params.score
      : Number(((prevHist * (attemptsCount - 1) + params.score) / attemptsCount).toFixed(2));
  const recentScore =
    attemptsCount === 1
      ? params.score
      : Number((0.4 * params.score + 0.6 * prevRecent).toFixed(2));
  const prevCorrectCount = Math.round((prevAcc / 100) * (attemptsCount - 1));
  const accuracyRate = Number(
    (((prevCorrectCount + (params.isCorrect ? 1 : 0)) / attemptsCount) * 100).toFixed(2)
  );

  const consecutiveSuccesses = params.isCorrect ? prevSucc + 1 : 0;
  const consecutiveFailures = params.isCorrect ? 0 : prevFail + 1;
  const sampleCap = attemptsCount === 1 ? 55 : attemptsCount === 2 ? 72 : 100;
  const failurePenalty = consecutiveFailures >= 2 ? Math.min(20, consecutiveFailures * 5) : 0;
  const rawMastery = recentScore * 0.6 + historicalScore * 0.25 + accuracyRate * 0.15;
  const masteryScore = Number(Math.max(0, Math.min(sampleCap, rawMastery - failurePenalty)).toFixed(2));

  let nextDiff = prevDiff;
  if (consecutiveSuccesses >= 3 && masteryScore >= 75 && nextDiff < 5) nextDiff += 1;
  else if (consecutiveFailures >= 2 && nextDiff > 1) nextDiff -= 1;

  await serviceClient.from('skill_mastery').upsert(
    {
      user_id: params.userId,
      language_id: params.languageId,
      skill_area: params.skillArea,
      objective_key: objectiveKey,
      mastery_score: masteryScore,
      accuracy_rate: accuracyRate,
      attempts_count: attemptsCount,
      recent_score: recentScore,
      historical_score: historicalScore,
      difficulty_level: nextDiff,
      consecutive_successes: consecutiveSuccesses,
      consecutive_failures: consecutiveFailures,
      last_practiced_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,language_id,skill_area,objective_key' }
  );

  return { masteryScore, difficultyLevel: nextDiff, consecutiveFailures };
}

export async function syncRecommendationsServer(
  serviceClient: SupabaseClient,
  userId: string,
  languageId: string
) {
  const ctx = await buildCompactStudentContext(serviceClient, userId, languageId);

  // Clear active auto-generated recommendations before regenerating
  await serviceClient
    .from('learning_recommendations')
    .delete()
    .eq('user_id', userId)
    .eq('language_id', languageId)
    .eq('status', 'active');

  const recs: Array<{
    user_id: string;
    language_id: string;
    recommendation_type: string;
    title: string;
    reason: string;
    target_skill: string | null;
    priority: number;
  }> = [];

  if (ctx.weakAreas.length > 0) {
    const topWeak = ctx.weakAreas[0];
    recs.push({
      user_id: userId,
      language_id: languageId,
      recommendation_type: 'weak_area_revision',
      title: `Revise ${topWeak.topic}`,
      reason: `You had ${topWeak.mistakes} mistake(s) in ${topWeak.skill}. Targeted revision will stabilize mastery.`,
      target_skill: topWeak.skill,
      priority: 1,
    });
  }

  if (ctx.dueVocabCount > 0) {
    recs.push({
      user_id: userId,
      language_id: languageId,
      recommendation_type: 'vocab_review',
      title: `Review ${ctx.dueVocabCount} due vocabulary card(s)`,
      reason: 'Spaced repetition review prevents forgetting and builds active recall.',
      target_skill: 'vocabulary',
      priority: 2,
    });
  }

  recs.push({
    user_id: userId,
    language_id: languageId,
    recommendation_type: 'writing_practice',
    title: `Practice ${ctx.currentLevel} Writing`,
    reason: 'Structured writing strengthens grammar accuracy and sentence cohesion.',
    target_skill: 'writing',
    priority: 3,
  });

  if (recs.length > 0) {
    await serviceClient.from('learning_recommendations').insert(recs);
  }

  return recs;
}
