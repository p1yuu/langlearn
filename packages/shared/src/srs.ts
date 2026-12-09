/**
 * FSRS-Inspired Deterministic Spaced Repetition Scheduler
 * Documented Parameters:
 * - INITIAL_STABILITY: [0.4, 1.0, 2.5, 5.0] days for ratings 1..4 (Again, Hard, Good, Easy)
 * - DIFFICULTY_DECAY: 0.15 adjustment per rating delta from Good (3)
 * - MATURE_THRESHOLD_DAYS: 14 days stability + activeRecallPassed = true
 * - Recognition alone cannot promote a card to 'mature'; active recall/production is required.
 */

export type SrsState = 'new' | 'learning' | 'review' | 'mature' | 'forgotten';
export type SrsRating = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy
export type ReviewMode = 'recognition' | 'recall' | 'contextual' | 'sentence_construction';

export interface SrsCardState {
  srsState: SrsState;
  stability: number; // days
  difficultyFactor: number; // 1.0 .. 10.0
  reps: number;
  lapses: number;
  activeRecallPassed: boolean;
  lastReviewedAt: string | null;
}

export interface SrsScheduleResult {
  nextState: SrsCardState;
  intervalDays: number;
  nextReviewAt: string;
  masteryScore: number; // 0-100
}

const INITIAL_STABILITY: Record<SrsRating, number> = {
  1: 0.25, // ~6 hours
  2: 0.8,
  3: 2.0,
  4: 4.5,
};

export function scheduleVocabularyReview(
  card: SrsCardState,
  rating: SrsRating,
  mode: ReviewMode,
  now: Date = new Date()
): SrsScheduleResult {
  const isActiveRecall = mode === 'recall' || mode === 'sentence_construction';
  const isSuccess = rating >= 2;

  let stability = card.stability;
  let difficultyFactor = card.difficultyFactor;
  let reps = card.reps;
  let lapses = card.lapses;
  const activeRecallPassed = card.activeRecallPassed || (isActiveRecall && rating >= 3);

  // Update difficulty factor (clamped 1..10)
  difficultyFactor = Number(
    Math.max(1, Math.min(10, difficultyFactor - (rating - 3) * 0.45)).toFixed(3)
  );

  let srsState: SrsState = card.srsState;

  if (!isSuccess) {
    // Forgotten / Again
    lapses += 1;
    reps = 0;
    stability = Math.max(0.25, Number((stability * 0.35).toFixed(3)));
    srsState = card.reps > 0 ? 'forgotten' : 'learning';
  } else {
    reps += 1;
    if (card.reps === 0) {
      stability = INITIAL_STABILITY[rating];
    } else {
      const easeMultiplier =
        rating === 2 ? 1.2 : rating === 3 ? 1.85 : 2.5;
      const difficultyScale = Math.max(0.75, 1.3 - difficultyFactor * 0.05);
      stability = Number(Math.min(180, stability * easeMultiplier * difficultyScale).toFixed(3));
    }

    if (stability >= 14 && activeRecallPassed && reps >= 3) {
      srsState = 'mature';
    } else if (reps >= 2 && stability >= 2) {
      srsState = 'review';
    } else {
      srsState = 'learning';
    }
  }

  const intervalDays = Number(Math.max(0.25, stability).toFixed(2));
  const nextReviewAt = new Date(now.getTime() + intervalDays * 86_400_000).toISOString();

  // Compute transparent mastery score (recognition alone capped at 70)
  const rawMastery = Math.min(100, Math.round((Math.log2(stability + 1) / Math.log2(21)) * 85 + (activeRecallPassed ? 15 : 0)));
  const masteryScore = activeRecallPassed ? rawMastery : Math.min(70, rawMastery);

  return {
    nextState: {
      srsState,
      stability,
      difficultyFactor,
      reps,
      lapses,
      activeRecallPassed,
      lastReviewedAt: now.toISOString(),
    },
    intervalDays,
    nextReviewAt,
    masteryScore,
  };
}
