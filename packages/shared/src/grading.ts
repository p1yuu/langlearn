import type { ExerciseType } from './constants';

export const OBJECTIVE_EXERCISE_TYPES = new Set<ExerciseType | string>([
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

export function isObjectiveExercise(exerciseType: string): boolean {
  return OBJECTIVE_EXERCISE_TYPES.has(exerciseType);
}

function normalizeAnswer(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:"'()]/g, '')
    .replace(/\s+/g, ' ');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export interface DeterministicGradeResult {
  isCorrect: boolean;
  score: number;
  errorSeverity: 'none' | 'minor' | 'major';
  correctedAnswer: string;
  explanation: string;
  encouragement: string;
  gradedBy: 'deterministic';
}

export function gradeObjectiveExercise(params: {
  exerciseType: string;
  userAnswer: string;
  correctAnswer: string;
  baseExplanation: string;
}): DeterministicGradeResult {
  const normUser = normalizeAnswer(params.userAnswer);
  const normExpected = normalizeAnswer(params.correctAnswer);

  if (normUser === normExpected && normUser.length > 0) {
    return {
      isCorrect: true,
      score: 100,
      errorSeverity: 'none',
      correctedAnswer: params.correctAnswer,
      explanation: params.baseExplanation || 'Accurate answer matching the target objective.',
      encouragement: 'Great work! Your answer is spot on.',
      gradedBy: 'deterministic',
    };
  }

  // Minor typo / word-order closeness check for non-multiple-choice
  const distance = levenshtein(normUser, normExpected);
  const maxLen = Math.max(1, normExpected.length);
  const isMinorTypo =
    params.exerciseType !== 'multiple_choice' &&
    params.exerciseType !== 'listening_comprehension' &&
    distance > 0 &&
    distance <= Math.max(2, Math.floor(maxLen * 0.15));

  if (isMinorTypo) {
    return {
      isCorrect: false,
      score: 65,
      errorSeverity: 'minor',
      correctedAnswer: params.correctAnswer,
      explanation: `Very close! Minor spelling or form difference. ${params.baseExplanation}`,
      encouragement: 'Almost there — check the exact spelling or ending.',
      gradedBy: 'deterministic',
    };
  }

  return {
    isCorrect: false,
    score: 0,
    errorSeverity: 'major',
    correctedAnswer: params.correctAnswer,
    explanation: params.baseExplanation || `Expected "${params.correctAnswer}".`,
    encouragement: 'Review the rule above and try the next practice item.',
    gradedBy: 'deterministic',
  };
}
