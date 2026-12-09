import {
  computeMasteryUpdate,
  calculateProgressIntelligence,
  scheduleVocabularyReview,
  gradeObjectiveExercise,
  isObjectiveExercise,
  type SkillMasteryState,
  type SrsCardState,
} from '../index';

describe('LangLearn V1.1 Deterministic Engines', () => {
  test('Adaptive Mastery never confuses 1 correct answer with permanent mastery', () => {
    const initial: SkillMasteryState = {
      skillArea: 'grammar',
      objectiveKey: 'en_a1_present_simple',
      masteryScore: 0,
      accuracyRate: 0,
      attemptsCount: 0,
      recentScore: 0,
      historicalScore: 0,
      difficultyLevel: 2,
      confidenceScore: 0.5,
      consecutiveSuccesses: 0,
      consecutiveFailures: 0,
      lastPracticedAt: null,
    };

    const afterOne = computeMasteryUpdate(initial, { score: 100, isCorrect: true, difficulty: 2 });
    expect(afterOne.nextState.masteryScore).toBeLessThanOrEqual(55);
    expect(afterOne.recommendedAction).toBe('maintain');

    const afterTwo = computeMasteryUpdate(afterOne.nextState, { score: 100, isCorrect: true, difficulty: 2 });
    expect(afterTwo.nextState.masteryScore).toBeLessThanOrEqual(72);

    const afterThree = computeMasteryUpdate(afterTwo.nextState, { score: 100, isCorrect: true, difficulty: 2 });
    expect(afterThree.nextState.masteryScore).toBeGreaterThan(75);
    expect(afterThree.recommendedAction).toBe('advance_difficulty');
    expect(afterThree.nextState.difficultyLevel).toBe(3);
  });

  test('Adaptive Mastery triggers easier practice and prerequisite revision on repeated failures', () => {
    const state: SkillMasteryState = {
      skillArea: 'grammar',
      objectiveKey: 'en_b1_present_perfect',
      masteryScore: 65,
      accuracyRate: 70,
      attemptsCount: 5,
      recentScore: 65,
      historicalScore: 65,
      difficultyLevel: 3,
      confidenceScore: 0.6,
      consecutiveSuccesses: 0,
      consecutiveFailures: 1,
      lastPracticedAt: new Date().toISOString(),
    };

    const fail2 = computeMasteryUpdate(state, { score: 0, isCorrect: false, difficulty: 3 });
    expect(fail2.recommendedAction).toBe('easier_practice');
    expect(fail2.nextState.difficultyLevel).toBe(2);

    const fail3 = computeMasteryUpdate(fail2.nextState, { score: 0, isCorrect: false, difficulty: 2 });
    expect(fail3.recommendedAction).toBe('prerequisite_revision');
    expect(fail3.nextState.difficultyLevel).toBe(1);
  });

  test('FSRS-inspired SRS requires active recall for mature state and handles forgotten cards', () => {
    const newCard: SrsCardState = {
      srsState: 'new',
      stability: 1,
      difficultyFactor: 5,
      reps: 0,
      lapses: 0,
      activeRecallPassed: false,
      lastReviewedAt: null,
    };

    // Recognition-only reviews cap mastery at 70 and never reach 'mature'
    const r1 = scheduleVocabularyReview(newCard, 4, 'recognition');
    const r2 = scheduleVocabularyReview(r1.nextState, 4, 'recognition');
    const r3 = scheduleVocabularyReview(r2.nextState, 4, 'recognition');
    expect(r3.nextState.srsState).not.toBe('mature');
    expect(r3.masteryScore).toBeLessThanOrEqual(70);

    // Active recall promotes to mature once stability >= 14
    const r4 = scheduleVocabularyReview(r3.nextState, 4, 'recall');
    expect(r4.nextState.activeRecallPassed).toBe(true);
    expect(r4.nextState.srsState).toBe('mature');

    // Rating 1 (Again) resets reps and marks forgotten
    const forgotten = scheduleVocabularyReview(r4.nextState, 1, 'recall');
    expect(forgotten.nextState.srsState).toBe('forgotten');
    expect(forgotten.nextState.lapses).toBe(1);
    expect(forgotten.nextState.reps).toBe(0);
  });

  test('Deterministic Objective Exercise Grader grades exact, minor typo, and major errors without LLM', () => {
    expect(isObjectiveExercise('multiple_choice')).toBe(true);
    expect(isObjectiveExercise('writing_prompt')).toBe(false);

    const exact = gradeObjectiveExercise({
      exerciseType: 'sentence_order',
      userAnswer: 'We visited the museum yesterday.',
      correctAnswer: 'We visited the museum yesterday',
      baseExplanation: 'Correct order.',
    });
    expect(exact.isCorrect).toBe(true);
    expect(exact.errorSeverity).toBe('none');

    const minor = gradeObjectiveExercise({
      exerciseType: 'fill_blank',
      userAnswer: 'cofee',
      correctAnswer: 'coffee',
      baseExplanation: 'Spelling check.',
    });
    expect(minor.isCorrect).toBe(false);
    expect(minor.errorSeverity).toBe('minor');
    expect(minor.score).toBe(65);

    const major = gradeObjectiveExercise({
      exerciseType: 'multiple_choice',
      userAnswer: 'going',
      correctAnswer: 'goes',
      baseExplanation: '3rd person singular.',
    });
    expect(major.isCorrect).toBe(false);
    expect(major.errorSeverity).toBe('major');
    expect(major.score).toBe(0);
  });

  test('Progress Intelligence calculates honest skill breakdown and weak reasons', () => {
    const summary = calculateProgressIntelligence({
      skills: [
        {
          skillArea: 'grammar',
          objectiveKey: 'overall',
          masteryScore: 42,
          accuracyRate: 50,
          attemptsCount: 4,
          recentScore: 40,
          historicalScore: 45,
          difficultyLevel: 2,
          confidenceScore: 0.6,
          consecutiveSuccesses: 0,
          consecutiveFailures: 2,
          lastPracticedAt: null,
        },
        {
          skillArea: 'vocabulary',
          objectiveKey: 'overall',
          masteryScore: 78,
          accuracyRate: 85,
          attemptsCount: 8,
          recentScore: 80,
          historicalScore: 76,
          difficultyLevel: 3,
          confidenceScore: 0.8,
          consecutiveSuccesses: 3,
          consecutiveFailures: 0,
          lastPracticedAt: null,
        },
      ],
      vocabTotal: 10,
      vocabMatureOrReview: 7,
    });

    expect(summary.overallProficiencyScore).toBe(60);
    expect(summary.estimatedCefr).toBe('B1');
    expect(summary.vocabularyRetentionRate).toBe(70);
    expect(summary.weakestSkills[0].skill).toBe('grammar');
    expect(summary.strongestSkills[0].skill).toBe('vocabulary');
  });
});
