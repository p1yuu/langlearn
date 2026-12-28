import {
  CEFR_LEVELS,
  LANGUAGE_CATALOG,
  scoreToCefr,
  nextCefrLevel,
  PlacementAssessmentResultSchema,
  GeneratedCurriculumSchema,
  AnswerEvaluationSchema,
  AiTutorReplySchema,
  getInterfaceStrings,
} from '../index';

describe('@langlearn/shared', () => {
  test('CEFR levels and score mapping work across A1-C2', () => {
    expect(CEFR_LEVELS).toEqual(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
    expect(scoreToCefr(15)).toBe('A1');
    expect(scoreToCefr(35)).toBe('A2');
    expect(scoreToCefr(55)).toBe('B1');
    expect(scoreToCefr(70)).toBe('B2');
    expect(scoreToCefr(82)).toBe('C1');
    expect(scoreToCefr(95)).toBe('C2');
    expect(nextCefrLevel('A1')).toBe('A2');
    expect(nextCefrLevel('C2')).toBe('C2');
  });

  test('Language catalog includes supported interface languages with honest content status', () => {
    expect(Object.keys(LANGUAGE_CATALOG)).toEqual(['en', 'de', 'es', 'fr', 'tr', 'ar']);
    expect(LANGUAGE_CATALOG.en.contentStatus).toBe('full');
    expect(LANGUAGE_CATALOG.tr.contentStatus).toBe('ai_dynamic');
  });

  test('Interface localization separates UI locale from target learning language', () => {
    expect(getInterfaceStrings('tr').signIn).toBe('Giriş Yap');
    expect(getInterfaceStrings('de').signIn).toBe('Anmelden');
    expect(getInterfaceStrings('unknown').signIn).toBe('Sign In');
  });

  test('Zod schemas validate AI responses and reject malformed payloads', () => {
    const validEval = AnswerEvaluationSchema.safeParse({
      isCorrect: false,
      score: 65,
      errorSeverity: 'minor',
      correctedAnswer: 'She goes to work.',
      explanation: 'Third-person singular takes -es.',
      grammarNotes: ['Present simple 3rd person'],
      encouragement: 'Close! Just watch the verb ending.',
    });
    expect(validEval.success).toBe(true);

    const invalidEval = AnswerEvaluationSchema.safeParse({
      isCorrect: 'yes',
      score: 150,
    });
    expect(invalidEval.success).toBe(false);

    const validPlacement = PlacementAssessmentResultSchema.safeParse({
      estimatedLevel: 'B1',
      verifiedLevel: null,
      overallScore: 60,
      skillScores: { grammar: 60, vocabulary: 65, reading: 55, writing: 60 },
      strengths: ['Everyday vocabulary'],
      weaknesses: ['Conditional tenses'],
      recommendedDailyMinutes: 20,
      summary: 'Preliminary B1 estimate from this short assessment; continue learning to refine the level with more evidence.',
    });
    expect(validPlacement.success).toBe(true);
    expect(validPlacement.success && validPlacement.data.verifiedLevel).toBeNull();
    expect(validPlacement.success && validPlacement.data.summary).toContain('Preliminary');

    const validTutor = AiTutorReplySchema.safeParse({
      reply: 'Great question! Let us practice past tense together.',
      vocabularyHighlights: [{ term: 'yesterday', meaning: 'the day before today', example: 'I studied yesterday.' }],
    });
    expect(validTutor.success).toBe(true);

    const invalidCurriculum = GeneratedCurriculumSchema.safeParse({
      pathTitle: 'Short',
      modules: [],
    });
    expect(invalidCurriculum.success).toBe(false);
  });
});
