import { supabase } from './supabase';
import type {
  AiTutorReply,
  AnswerEvaluation,
  CefrLevel,
  LanguageCode,
  PlacementAssessmentResult,
  SpeakingEvaluation,
  TeachingMode,
  WritingEvaluation,
  WritingTaskType,
} from '@langlearn/shared';

async function invokeFunction<T>(name: string, body?: Record<string, unknown>, method: 'POST' | 'GET' = 'POST'): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, {
    method,
    body: method === 'POST' ? body : undefined,
  });
  if (error) {
    throw new Error(error.message || `Function ${name} failed`);
  }
  if (!data) {
    throw new Error(`Function ${name} returned empty response`);
  }
  return data;
}

export async function fetchLanguages() {
  const { data, error } = await supabase
    .from('languages')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function fetchLearningGoals() {
  const { data, error } = await supabase
    .from('learning_goals')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function fetchProfileBundle() {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return null;

  const [{ data: profile }, { data: streak }, { data: langProfiles }, { data: usage }] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('learning_streaks').select('*').eq('user_id', userId).maybeSingle(),
      supabase
        .from('user_language_profiles')
        .select('*, languages(*), learning_goals(*)')
        .eq('user_id', userId)
        .eq('is_active', true),
      supabase.from('usage_limits').select('*').eq('user_id', userId).maybeSingle(),
    ]);

  return {
    profile,
    streak,
    activeLanguageProfile: langProfiles?.[0] ?? null,
    usage,
  };
}

export async function saveOnboardingSelection(params: {
  languageCode: LanguageCode;
  goalSlug: string;
  dailyGoalMinutes: number;
  interfaceLocale: LanguageCode;
  displayName?: string;
}) {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) throw new Error('Not authenticated');

  const [{ data: lang }, { data: goal }] = await Promise.all([
    supabase.from('languages').select('id').eq('code', params.languageCode).single(),
    supabase.from('learning_goals').select('id').eq('slug', params.goalSlug).maybeSingle(),
  ]);

  if (!lang) throw new Error('Selected language not found');

  await supabase
    .from('profiles')
    .update({
      interface_language_code: params.interfaceLocale,
      daily_goal_minutes: params.dailyGoalMinutes,
      ...(params.displayName ? { display_name: params.displayName } : {}),
      onboarding_completed: true,
    })
    .eq('id', userId);

  await supabase
    .from('user_language_profiles')
    .update({ is_active: false })
    .eq('user_id', userId);

  const { error } = await supabase.from('user_language_profiles').upsert(
    {
      user_id: userId,
      language_id: lang.id,
      goal_id: goal?.id ?? null,
      daily_target_minutes: params.dailyGoalMinutes,
      is_active: true,
    },
    { onConflict: 'user_id,language_id' }
  );
  if (error) throw error;
}

export async function fetchPlacementQuestions(languageCode: LanguageCode) {
  const { data: lang } = await supabase
    .from('languages')
    .select('id')
    .eq('code', languageCode)
    .single();
  if (!lang) return [];

  const { data, error } = await supabase
    .from('placement_questions_public')
    .select('*')
    .eq('language_id', lang.id)
    .order('order_index', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function submitPlacementAssessment(params: {
  languageCode: LanguageCode;
  answers: { questionId: string; userResponse: string }[];
}) {
  return invokeFunction<{ testId: string; assessment: PlacementAssessmentResult }>('placement-assess', params);
}

export async function generatePersonalizedCurriculum(params: {
  languageCode: LanguageCode;
  goalSlug?: string;
  currentLevel?: CefrLevel;
  dailyMinutes?: number;
}) {
  return invokeFunction<{ path: Record<string, unknown>; modules: Record<string, unknown>[] }>(
    'curriculum-generate',
    params
  );
}

export async function fetchActiveCurriculum(languageCode: LanguageCode) {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return null;

  const { data: lang } = await supabase
    .from('languages')
    .select('id')
    .eq('code', languageCode)
    .maybeSingle();
  if (!lang) return null;

  const { data: path } = await supabase
    .from('learning_paths')
    .select('*')
    .eq('user_id', userId)
    .eq('language_id', lang.id)
    .eq('is_active', true)
    .maybeSingle();

  if (!path) return null;

  const { data: modules } = await supabase
    .from('learning_modules')
    .select('*, lessons(*, user_lesson_progress(*))')
    .eq('path_id', path.id)
    .order('order_index', { ascending: true });

  return { path, modules: modules ?? [] };
}

export async function loadOrGenerateLesson(lessonId: string) {
  return invokeFunction<{
    lesson: Record<string, unknown>;
    contents: Record<string, unknown>[];
    exercises: Record<string, unknown>[];
    cached: boolean;
  }>('lesson-generate', { lessonId });
}

export async function evaluateExerciseAnswer(exerciseId: string, userAnswer: string) {
  return invokeFunction<{ evaluation: AnswerEvaluation }>('answer-evaluate', {
    exerciseId,
    userAnswer,
  });
}

export async function completeLesson(lessonId: string, score: number, xpEarned: number) {
  const { data, error } = await supabase.rpc('record_lesson_completion', {
    p_lesson_id: lessonId,
    p_score: score,
    p_xp_earned: xpEarned,
    p_minutes_practiced: 10,
  });
  if (error) throw error;
  return data;
}

export async function sendAiTutorMessage(params: {
  conversationId?: string;
  languageCode: LanguageCode;
  mode: TeachingMode;
  message: string;
}) {
  return invokeFunction<{
    conversationId: string;
    reply: AiTutorReply;
    studentContext?: { level: string; weakAreasCount: number; dueVocabCount: number };
    provider: string;
  }>('ai-tutor', params);
}

export async function fetchDueVocabulary(languageCode: LanguageCode) {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  const baseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:56421';
  const res = await fetch(`${baseUrl}/functions/v1/vocabulary-review?languageCode=${encodeURIComponent(languageCode)}`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) throw new Error('Failed to load vocabulary cards');
  return res.json() as Promise<{ cards: Record<string, unknown>[] }>;
}

export async function submitVocabularyReview(params: {
  vocabularyId: string;
  rating: 1 | 2 | 3 | 4;
  mode: 'recognition' | 'recall' | 'contextual' | 'sentence_construction';
  userResponse?: string;
}) {
  return invokeFunction<{
    vocabularyId: string;
    previousState: string;
    newState: string;
    masteryScore: number;
    stabilityDays: number;
    nextReviewAt: string;
  }>('vocabulary-review', params);
}

export async function submitWritingEvaluation(params: {
  languageCode: LanguageCode;
  taskType: WritingTaskType;
  prompt: string;
  submissionText: string;
}) {
  return invokeFunction<{ submissionId: string; evaluation: WritingEvaluation }>('writing-evaluate', params);
}

export async function submitSpeakingEvaluation(params: {
  languageCode: LanguageCode;
  prompt: string;
  transcriptHint?: string;
}) {
  return invokeFunction<{ sessionId: string; evaluation: SpeakingEvaluation }>('speaking-evaluate', params);
}

export async function fetchRecommendationsAndContext(languageCode: LanguageCode) {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  const baseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:56421';
  const res = await fetch(`${baseUrl}/functions/v1/recommendations-sync?languageCode=${encodeURIComponent(languageCode)}`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) throw new Error('Failed to sync recommendations');
  return res.json() as Promise<{
    recommendations: Record<string, unknown>[];
    context: {
      currentLevel: string;
      verifiedLevel: string | null;
      completedLessonsCount: number;
      weakAreas: { skill: string; topic: string; mistakes: number }[];
      skillMastery: { skill: string; score: number; difficulty: number }[];
      dueVocabCount: number;
      recommendedNextLesson?: { id: string; title: string; levelCode: string } | null;
      memorizationVsUnderstandingRisk?: boolean;
    };
  }>;
}

export async function fetchCatalogCurriculum(languageCode: LanguageCode) {
  const { data: lang } = await supabase.from('languages').select('id').eq('code', languageCode).maybeSingle();
  if (!lang) return [];

  const [{ data: units }, { data: lessons }, { data: prereqs }, { data: progress }] = await Promise.all([
    supabase.from('curriculum_units').select('*').eq('language_id', lang.id).order('order_index'),
    supabase
      .from('lessons')
      .select('*')
      .eq('language_id', lang.id)
      .eq('is_catalog_template', true)
      .eq('is_published', true)
      .order('order_index'),
    supabase.from('lesson_prerequisites').select('*'),
    supabase.from('user_lesson_progress').select('lesson_id, status, score'),
  ]);

  const progressMap = new Map(
    (progress ?? []).map((p) => [p.lesson_id, { status: p.status, score: Number(p.score ?? 0) }])
  );
  const lessonMinPass = new Map((lessons ?? []).map((l) => [l.id, Number(l.min_pass_score ?? 70)]));
  const prereqMap = new Map<string, string[]>();
  for (const pr of prereqs ?? []) {
    const arr = prereqMap.get(pr.lesson_id) ?? [];
    arr.push(pr.prerequisite_lesson_id);
    prereqMap.set(pr.lesson_id, arr);
  }

  return (units ?? []).map((u) => ({
    ...u,
    lessons: (lessons ?? [])
      .filter((l) => l.unit_id === u.id)
      .map((l) => {
        const reqIds = prereqMap.get(l.id) ?? [];
        const unlocked = reqIds.every((id) => {
          const p = progressMap.get(id);
          const minPass = lessonMinPass.get(id) ?? 70;
          return p?.status === 'completed' && p.score >= minPass;
        });
        const ownProg = progressMap.get(l.id);
        const minOwn = Number(l.min_pass_score ?? 70);
        const passed = ownProg?.status === 'completed' && ownProg.score >= minOwn;
        return {
          ...l,
          completed: ownProg?.status === 'completed',
          passed,
          score: ownProg?.score ?? null,
          unlocked,
        };
      }),
  }));
}

export async function fetchProgressOverview() {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return null;

  const [
    { data: streak },
    { data: weakAreas },
    { data: vocab },
    { data: lessonsDone },
    { data: placements },
    { data: skillMastery },
    { data: achievements },
  ] = await Promise.all([
    supabase.from('learning_streaks').select('*').eq('user_id', userId).maybeSingle(),
    supabase
      .from('user_weak_areas')
      .select('*')
      .eq('user_id', userId)
      .eq('resolved', false)
      .order('mistake_count', { ascending: false }),
    supabase.from('user_vocabulary').select('*, vocabulary(*)').eq('user_id', userId).limit(25),
    supabase.from('user_lesson_progress').select('*').eq('user_id', userId).eq('status', 'completed'),
    supabase.from('placement_tests').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(3),
    supabase.from('skill_mastery').select('*').eq('user_id', userId).eq('objective_key', 'overall'),
    supabase.from('user_achievements').select('*, achievements(*)').eq('user_id', userId),
  ]);

  return {
    streak,
    weakAreas: weakAreas ?? [],
    vocabulary: vocab ?? [],
    completedLessonsCount: lessonsDone?.length ?? 0,
    recentPlacements: placements ?? [],
    skillMastery: skillMastery ?? [],
    achievements: achievements ?? [],
  };
}
