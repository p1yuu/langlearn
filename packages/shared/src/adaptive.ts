import { scoreToCefr, type CefrLevel } from './constants';

export interface SkillMasteryState {
  skillArea: string;
  objectiveKey: string;
  masteryScore: number; // 0-100
  accuracyRate: number; // 0-100
  attemptsCount: number;
  recentScore: number; // EMA 0-100
  historicalScore: number; // cumulative avg 0-100
  difficultyLevel: number; // 1-5
  confidenceScore: number; // 0-1
  consecutiveSuccesses: number;
  consecutiveFailures: number;
  lastPracticedAt: string | null;
}

export interface MasteryAttemptInput {
  score: number; // 0-100
  isCorrect: boolean;
  difficulty: number; // 1-5
  confidence?: number; // 0-1
  nowIso?: string;
}

export interface AdaptiveUpdateResult {
  nextState: SkillMasteryState;
  recommendedAction: 'advance_difficulty' | 'maintain' | 'easier_practice' | 'prerequisite_revision';
  masteryDelta: number;
}

const EMA_ALPHA = 0.4;
const DAILY_DECAY_RATE = 0.015; // 1.5% decay per inactive day after 2 days

export function applyTimeDecay(score: number, lastPracticedAt: string | null, now: Date): number {
  if (!lastPracticedAt) return score;
  const elapsedDays = Math.max(0, (now.getTime() - new Date(lastPracticedAt).getTime()) / 86_400_000);
  if (elapsedDays <= 2) return score;
  const decayDays = Math.min(30, elapsedDays - 2);
  const factor = Math.max(0.65, 1 - decayDays * DAILY_DECAY_RATE);
  return Number((score * factor).toFixed(2));
}

/**
 * Transparent, deterministic mastery scoring model.
 * Never confuses a single correct answer with permanent mastery:
 * - attemptsCount = 1 caps mastery at 55
 * - attemptsCount = 2 caps mastery at 72
 * - attemptsCount >= 3 allows up to 100 based on decayed recent + historical + difficulty weight
 */
export function computeMasteryUpdate(
  prev: SkillMasteryState,
  attempt: MasteryAttemptInput
): AdaptiveUpdateResult {
  const now = attempt.nowIso ? new Date(attempt.nowIso) : new Date();
  const clampedScore = Math.max(0, Math.min(100, attempt.score));
  const difficulty = Math.max(1, Math.min(5, attempt.difficulty));
  const confidence = Math.max(0, Math.min(1, attempt.confidence ?? 0.7));

  const decayedPrevRecent = applyTimeDecay(prev.recentScore, prev.lastPracticedAt, now);
  const attemptsCount = prev.attemptsCount + 1;

  const historicalScore =
    prev.attemptsCount === 0
      ? clampedScore
      : Number(((prev.historicalScore * prev.attemptsCount + clampedScore) / attemptsCount).toFixed(2));

  const recentScore =
    prev.attemptsCount === 0
      ? clampedScore
      : Number((EMA_ALPHA * clampedScore + (1 - EMA_ALPHA) * decayedPrevRecent).toFixed(2));

  const prevCorrectCount = Math.round((prev.accuracyRate / 100) * prev.attemptsCount);
  const accuracyRate = Number((((prevCorrectCount + (attempt.isCorrect ? 1 : 0)) / attemptsCount) * 100).toFixed(2));

  const consecutiveSuccesses = attempt.isCorrect ? prev.consecutiveSuccesses + 1 : 0;
  const consecutiveFailures = attempt.isCorrect ? 0 : prev.consecutiveFailures + 1;

  // Difficulty bonus: higher difficulty attempts earn slightly higher mastery weight
  const difficultyMultiplier = 0.9 + difficulty * 0.03; // 0.93 .. 1.05
  const rawMastery = (recentScore * 0.6 + historicalScore * 0.25 + accuracyRate * 0.15) * difficultyMultiplier;

  // Sample-size cap so 1 lucky answer never equals mastery
  const sampleCap = attemptsCount === 1 ? 55 : attemptsCount === 2 ? 72 : 100;
  const failurePenalty = consecutiveFailures >= 2 ? Math.min(20, consecutiveFailures * 5) : 0;
  const masteryScore = Number(
    Math.max(0, Math.min(sampleCap, rawMastery - failurePenalty)).toFixed(2)
  );

  let nextDifficulty = prev.difficultyLevel;
  let recommendedAction: AdaptiveUpdateResult['recommendedAction'] = 'maintain';

  if (consecutiveSuccesses >= 3 && masteryScore >= 75 && nextDifficulty < 5) {
    nextDifficulty += 1;
    recommendedAction = 'advance_difficulty';
  } else if (consecutiveFailures >= 3) {
    nextDifficulty = Math.max(1, nextDifficulty - 1);
    recommendedAction = 'prerequisite_revision';
  } else if (consecutiveFailures >= 2) {
    nextDifficulty = Math.max(1, nextDifficulty - 1);
    recommendedAction = 'easier_practice';
  }

  return {
    nextState: {
      ...prev,
      masteryScore,
      accuracyRate,
      attemptsCount,
      recentScore,
      historicalScore,
      difficultyLevel: nextDifficulty,
      confidenceScore: Number(((prev.confidenceScore + confidence) / 2).toFixed(3)),
      consecutiveSuccesses,
      consecutiveFailures,
      lastPracticedAt: now.toISOString(),
    },
    recommendedAction,
    masteryDelta: Number((masteryScore - prev.masteryScore).toFixed(2)),
  };
}

export interface ProgressIntelligenceSummary {
  overallProficiencyScore: number;
  estimatedCefr: CefrLevel;
  grammarMastery: number;
  vocabularyRetentionRate: number;
  weakestSkills: { skill: string; score: number; reason: string }[];
  strongestSkills: { skill: string; score: number }[];
}

export function calculateProgressIntelligence(params: {
  skills: SkillMasteryState[];
  vocabTotal: number;
  vocabMatureOrReview: number;
}): ProgressIntelligenceSummary {
  const { skills, vocabTotal, vocabMatureOrReview } = params;
  const overallProficiencyScore = skills.length
    ? Math.round(skills.reduce((s, k) => s + k.masteryScore, 0) / skills.length)
    : 0;

  const grammarSkills = skills.filter((s) => s.skillArea === 'grammar');
  const grammarMastery = grammarSkills.length
    ? Math.round(grammarSkills.reduce((s, k) => s + k.masteryScore, 0) / grammarSkills.length)
    : 0;

  const vocabularyRetentionRate =
    vocabTotal > 0 ? Math.round((vocabMatureOrReview / vocabTotal) * 100) : 0;

  const sortedAsc = [...skills].sort((a, b) => a.masteryScore - b.masteryScore);
  const weakestSkills = sortedAsc
    .filter((s) => s.masteryScore < 70 || s.consecutiveFailures > 0)
    .slice(0, 3)
    .map((s) => ({
      skill: s.skillArea,
      score: Math.round(s.masteryScore),
      reason:
        s.consecutiveFailures >= 2
          ? `${s.consecutiveFailures} recent mistakes in ${s.skillArea}`
          : s.attemptsCount < 3
            ? `Needs more practice (${s.attemptsCount} attempts)`
            : `Mastery below 70% (${Math.round(s.masteryScore)}%)`,
    }));

  const strongestSkills = [...skills]
    .sort((a, b) => b.masteryScore - a.masteryScore)
    .slice(0, 3)
    .map((s) => ({ skill: s.skillArea, score: Math.round(s.masteryScore) }));

  return {
    overallProficiencyScore,
    estimatedCefr: scoreToCefr(overallProficiencyScore),
    grammarMastery,
    vocabularyRetentionRate,
    weakestSkills,
    strongestSkills,
  };
}
