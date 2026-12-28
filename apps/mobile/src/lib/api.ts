import { supabase, supabaseUrl } from './supabase';
import { trackActivationEvent } from './activation';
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
import type { LearningField } from '../store/appStore';

function throwOnError(error: { message: string } | null | undefined): void {
  if (error) throw new Error(error.message);
}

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
  const { data: userData, error: userError } = await supabase.auth.getUser();
  throwOnError(userError);
  const userId = userData.user?.id;
  if (!userId) return null;

  const [profileRes, streakRes, langProfilesRes, usageRes] =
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

  [profileRes, streakRes, langProfilesRes, usageRes].forEach((result) => throwOnError(result.error));

  return {
    profile: profileRes.data,
    streak: streakRes.data,
    activeLanguageProfile: langProfilesRes.data?.[0] ?? null,
    usage: usageRes.data,
  };
}

export async function saveOnboardingSelection(params: {
  languageCode: LanguageCode;
  goalSlug: string;
  dailyGoalMinutes: number;
  interfaceLocale: LanguageCode;
  displayName?: string;
  learningField?: LearningField;
}) {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) throw new Error('Not authenticated');

  const [langRes, goalRes] = await Promise.all([
    supabase.from('languages').select('id').eq('code', params.languageCode).single(),
    supabase.from('learning_goals').select('id').eq('slug', params.goalSlug).maybeSingle(),
  ]);
  throwOnError(langRes.error);
  throwOnError(goalRes.error);
  const lang = langRes.data;
  const goal = goalRes.data;

  if (!lang) throw new Error('Selected language not found');

  const profileUpdate = await supabase
    .from('profiles')
    .update({
      interface_language_code: params.interfaceLocale,
      daily_goal_minutes: params.dailyGoalMinutes,
      ...(params.displayName ? { display_name: params.displayName } : {}),
      // Keep the account in onboarding until the placement/plan step succeeds.
      // Marking this early makes a half-finished onboarding look complete.
      onboarding_completed: false,
    })
    .eq('id', userId);
  throwOnError(profileUpdate.error);

  const deactivateProfiles = await supabase
    .from('user_language_profiles')
    .update({ is_active: false })
    .eq('user_id', userId);
  throwOnError(deactivateProfiles.error);

  const { error } = await supabase.from('user_language_profiles').upsert(
    {
      user_id: userId,
      language_id: lang.id,
      goal_id: goal?.id ?? null,
      daily_target_minutes: params.dailyGoalMinutes,
      learning_field_code: params.learningField ?? 'general',
      is_active: true,
    },
    { onConflict: 'user_id,language_id' }
  );
  if (error) throw error;
}

export async function saveLearningField(field: LearningField) {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) throw new Error('Not authenticated');
  const { error } = await supabase.from('user_language_profiles').update({ learning_field_code: field }).eq('user_id', userId).eq('is_active', true);
  throwOnError(error);
}

export async function fetchPlacementQuestions(languageCode: LanguageCode) {
  const langRes = await supabase
    .from('languages')
    .select('id')
    .eq('code', languageCode)
    .single();
  throwOnError(langRes.error);
  const lang = langRes.data;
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
  const result = await invokeFunction<{ testId: string; assessment: PlacementAssessmentResult }>('placement-assess', params);
  void trackActivationEvent('placement_completed', result.testId, { languageCode: params.languageCode, verifiedLevel: result.assessment.verifiedLevel });
  return result;
}

export async function generatePersonalizedCurriculum(params: {
  languageCode: LanguageCode;
  goalSlug?: string;
  currentLevel?: CefrLevel;
  dailyMinutes?: number;
  learningField?: LearningField;
}) {
  const result = await invokeFunction<{ path: Record<string, unknown>; modules: Record<string, unknown>[] }>(
    'curriculum-generate',
    params
  );
  void trackActivationEvent('learning_path_created', String(result.path.id ?? 'path'), { languageCode: params.languageCode, moduleCount: result.modules.length });
  return result;
}

export async function markOnboardingCompleted() {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  throwOnError(userError);
  const userId = userData.user?.id;
  if (!userId) throw new Error('Not authenticated');

  const { error } = await supabase.from('profiles').update({ onboarding_completed: true }).eq('id', userId);
  throwOnError(error);
}

export async function fetchActiveCurriculum(languageCode: LanguageCode) {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  throwOnError(userError);
  const userId = userData.user?.id;
  if (!userId) return null;

  const langRes = await supabase
    .from('languages')
    .select('id')
    .eq('code', languageCode)
    .maybeSingle();
  throwOnError(langRes.error);
  const lang = langRes.data;
  if (!lang) return null;

  const pathRes = await supabase
    .from('learning_paths')
    .select('*')
    .eq('user_id', userId)
    .eq('language_id', lang.id)
    .eq('is_active', true)
    .maybeSingle();
  throwOnError(pathRes.error);
  const path = pathRes.data;

  if (!path) return null;

  const modulesRes = await supabase
    .from('learning_modules')
    .select('*, lessons(*, user_lesson_progress(*))')
    .eq('path_id', path.id)
    .order('order_index', { ascending: true });
  throwOnError(modulesRes.error);

  return { path, modules: modulesRes.data ?? [] };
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
  if (error) {
    if (error.message.includes('PREREQUISITE_NOT_MET')) {
      throw new Error('Complete the previous lesson with the required score before continuing.');
    }
    if (error.message.includes('INVALID_SCORE')) {
      throw new Error('The lesson score is invalid. Please try the lesson again.');
    }
    throw error;
  }
  void trackActivationEvent('first_lesson_completed', 'milestone', { lessonId, score, xpEarned });
  return data;
}

export async function sendAiTutorMessage(params: {
  conversationId?: string;
  languageCode: LanguageCode;
  learningField?: LearningField;
  mode: TeachingMode;
  message: string;
}) {
  const result = await invokeFunction<{
    conversationId: string;
    reply: AiTutorReply;
    studentContext?: { level: string; weakAreasCount: number; dueVocabCount: number };
    provider: string;
  }>('ai-tutor', params);
  void trackActivationEvent('first_ai_tutor_interaction', 'milestone', { languageCode: params.languageCode, mode: params.mode, provider: result.provider });
  return result;
}

export type ConversationalLearnerProfile = {
  nativeLanguage: string;
  targetLanguage: string;
  estimatedLevel: CefrLevel;
  objective: string | null;
  professionalDomain: string | null;
  interestDomains: string[];
  dailyMinutes: number | null;
  skillPriorities: Record<string, number>;
  strengths: string[];
  weaknesses: string[];
  learningHistory: string;
  targetDate: string | null;
};

export async function sendOnboardingMessage(params: {
  sessionId?: string;
  message: string;
  nativeLanguage: LanguageCode;
}) {
  return invokeFunction<{
    sessionId: string;
    reply: string;
    nextQuestion: string;
    isComplete: boolean;
    summary: string | null;
    profile: ConversationalLearnerProfile;
    provider: string;
  }>('onboarding-chat', params);
}

export async function confirmOnboardingProfile(sessionId: string) {
  return invokeFunction<{ sessionId: string; confirmed: boolean; profile: ConversationalLearnerProfile }>('onboarding-chat', { sessionId, confirm: true });
}

export async function fetchDueVocabulary(languageCode: LanguageCode) {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  throwOnError(sessionError);
  const token = sessionData.session?.access_token;
  const res = await fetch(`${supabaseUrl}/functions/v1/vocabulary-review?languageCode=${encodeURIComponent(languageCode)}`, {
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
  const result = await invokeFunction<{
    vocabularyId: string;
    previousState: string;
    newState: string;
    masteryScore: number;
    stabilityDays: number;
    nextReviewAt: string;
  }>('vocabulary-review', params);
  void trackActivationEvent('first_vocabulary_review', 'milestone', { vocabularyId: params.vocabularyId, rating: params.rating, mode: params.mode });
  return result;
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
  const result = await invokeFunction<{ sessionId: string; evaluation: SpeakingEvaluation }>('speaking-evaluate', params);
  void trackActivationEvent('first_speech_exercise', 'milestone', { sessionId: result.sessionId, languageCode: params.languageCode });
  return result;
}

export async function fetchRecommendationsAndContext(languageCode: LanguageCode) {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  throwOnError(sessionError);
  const token = sessionData.session?.access_token;
  const res = await fetch(`${supabaseUrl}/functions/v1/recommendations-sync?languageCode=${encodeURIComponent(languageCode)}`, {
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

export async function fetchCatalogCurriculum(languageCode: LanguageCode, learningField: LearningField = 'general') {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  throwOnError(userError);
  const userId = userData.user?.id;
  const langRes = await supabase.from('languages').select('id').eq('code', languageCode).maybeSingle();
  throwOnError(langRes.error);
  const lang = langRes.data;
  if (!lang) return [];

  const [unitsRes, lessonsRes, prereqsRes, progressRes] = await Promise.all([
    supabase.from('curriculum_units').select('*').eq('language_id', lang.id).eq('learning_field_code', learningField).order('order_index'),
    supabase
      .from('lessons')
      .select('*')
      .eq('language_id', lang.id)
      .eq('learning_field_code', learningField)
      .eq('is_catalog_template', true)
      .eq('is_published', true)
      .order('order_index'),
    supabase.from('lesson_prerequisites').select('*'),
    userId
      ? supabase.from('user_lesson_progress').select('lesson_id, status, score').eq('user_id', userId)
      : Promise.resolve({ data: [], error: null }),
  ]);

  [unitsRes, lessonsRes, prereqsRes, progressRes].forEach((result) => throwOnError(result.error));
  const units = unitsRes.data;
  const lessons = lessonsRes.data;
  const prereqs = prereqsRes.data;
  const progress = progressRes.data;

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
  const { data: userData, error: userError } = await supabase.auth.getUser();
  throwOnError(userError);
  const userId = userData.user?.id;
  if (!userId) return null;

  const [
    streakRes,
    weakAreasRes,
    vocabRes,
    lessonsDoneRes,
    placementsRes,
    skillMasteryRes,
    achievementsRes,
    mistakesRes,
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
    supabase.from('student_mistakes').select('id, topic_key, mistake_type, occurrence_count, last_observed_at, review_status, provider').eq('user_id', userId).eq('resolved', false).order('occurrence_count', { ascending: false }).limit(10),
  ]);

  [streakRes, weakAreasRes, vocabRes, lessonsDoneRes, placementsRes, skillMasteryRes, achievementsRes, mistakesRes].forEach((result) =>
    throwOnError(result.error)
  );

  return {
    streak: streakRes.data,
    weakAreas: weakAreasRes.data ?? [],
    vocabulary: vocabRes.data ?? [],
    completedLessonsCount: lessonsDoneRes.data?.length ?? 0,
    recentPlacements: placementsRes.data ?? [],
    skillMastery: skillMasteryRes.data ?? [],
    achievements: achievementsRes.data ?? [],
    mistakes: mistakesRes.data ?? [],
  };
}

export async function fetchLeaderboard(limit = 10) {
  const { data, error } = await supabase.rpc('get_learning_leaderboard', { p_limit: limit });
  throwOnError(error);
  return (data ?? []) as {
    rank: number;
    learner_name: string;
    total_xp: number;
    current_streak: number;
    is_you: boolean;
  }[];
}

export async function saveStudyPlan(params: { languageCode: LanguageCode; objective: string; dailyMinutes: number; studyDays: number; weeks: number; plan: Record<string, unknown>; plannedMinutes: number }) {
  const { data: language, error: languageError } = await supabase.from('languages').select('id').eq('code', params.languageCode).single();
  throwOnError(languageError);
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user || !language) throw new Error('Not authenticated or language unavailable');
  const { data, error } = await supabase.from('user_study_plans').upsert({ user_id: userData.user.id, language_id: language.id, objective: params.objective, daily_minutes: params.dailyMinutes, study_days: params.studyDays, weeks: params.weeks, planned_minutes: params.plannedMinutes, plan_json: params.plan }, { onConflict: 'user_id,language_id' }).select().single();
  throwOnError(error);
  return data;
}
