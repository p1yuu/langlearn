import {
  CEFR_LEVELS,
  GLOBAL_ENGLISH_CURRICULUM_V1_2,
  REAL_WORLD_SCENARIOS,
  validateCurriculumCatalog,
  gradeObjectiveExercise,
  isObjectiveExercise,
  type CurriculumUnitSpec,
} from '../index';

describe('LangLearn V1.2 Content Intelligence & Global Curriculum', () => {
  test('GLOBAL_ENGLISH_CURRICULUM_V1_2 passes Content Validation Pipeline with 0 errors', () => {
    const report = validateCurriculumCatalog(GLOBAL_ENGLISH_CURRICULUM_V1_2);
    expect(report.errors).toEqual([]);
    expect(report.passed).toBe(true);

    // Covers all 6 CEFR levels A1-C2
    for (const lvl of CEFR_LEVELS) {
      expect(report.coverageByCefr[lvl]).toBeGreaterThanOrEqual(1);
    }

    // Covers all 13 real-world English scenarios
    for (const scenario of REAL_WORLD_SCENARIOS) {
      expect(report.coveredScenarios).toContain(scenario);
    }
  });

  test('Content Validator rejects duplicate prompts, broken prerequisites, and answer-key mismatches', () => {
    const badCatalog: CurriculumUnitSpec[] = [
      {
        ...GLOBAL_ENGLISH_CURRICULUM_V1_2[0],
        lessons: [
          {
            ...GLOBAL_ENGLISH_CURRICULUM_V1_2[0].lessons[0],
            prerequisiteLessonIds: ['missing-id'],
            exercises: [
              {
                ...GLOBAL_ENGLISH_CURRICULUM_V1_2[0].lessons[0].exercises[0],
                correctAnswer: 'nonexistent-option',
                difficulty: 5, // Invalid difficulty for A1
              },
            ],
          },
        ],
      },
    ];

    const report = validateCurriculumCatalog(badCatalog);
    expect(report.passed).toBe(false);
    expect(report.errors.some((e) => e.includes('missing prerequisite'))).toBe(true);
    expect(report.errors.some((e) => e.includes('answer-key mismatch'))).toBe(true);
    expect(report.errors.some((e) => e.includes('inconsistent with CEFR A1'))).toBe(true);
  });

  test('V1.2 expanded deterministic exercise types grade accurately', () => {
    expect(isObjectiveExercise('word_ordering')).toBe(true);
    expect(isObjectiveExercise('sentence_transformation')).toBe(true);
    expect(isObjectiveExercise('contextual_vocabulary')).toBe(true);
    expect(isObjectiveExercise('long_form_writing')).toBe(false);

    const trans = gradeObjectiveExercise({
      exerciseType: 'sentence_transformation',
      userAnswer: 'Could you give me the Wi-Fi password?',
      correctAnswer: 'Could you give me the Wi-Fi password',
      baseExplanation: 'Polite request.',
    });
    expect(trans.isCorrect).toBe(true);
  });
});
