import { aggregateMistakes, buildLearningDna, buildRoadmap, calculateLearningValue, memoryGuardian } from '../learning-intelligence';

describe('Directive 182 learning intelligence', () => {
  it('keeps insufficient DNA evidence unknown and recommends weakest supported skill', () => {
    const dna = buildLearningDna([{ skill: 'grammar', score: 40, source: 'placement' }, { skill: 'grammar', score: 60, source: 'exercise' }, { skill: 'vocabulary', score: 90, source: 'placement' }]);
    expect(dna.skills.grammar.score).toBe(50);
    expect(dna.skills.vocabulary.score).toBeNull();
    expect(dna.recommendedFocus).toBe('grammar');
  });
  it('deduplicates repeated mistakes without fabricating corrections', () => {
    const rows = aggregateMistakes([{ userId: 'u', category: 'tense', sourceId: 'a', isCorrect: false }, { userId: 'u', category: 'tense', sourceId: 'b', isCorrect: false, correction: 'reviewed correction', provider: 'mock', reviewStatus: 'reviewed' }]);
    expect(rows[0]).toMatchObject({ observationCount: 2, repeated: true, contentGap: false });
  });
  it('uses the existing SRS dates and respects the daily budget', () => {
    const now = new Date('2026-01-10T12:00:00Z');
    const result = memoryGuardian([{ id: 'old', nextReviewAt: '2026-01-01T00:00:00Z', lastReviewedAt: null, masteryScore: 20, srsState: 'review' }, { id: 'future', nextReviewAt: '2026-01-12T00:00:00Z', lastReviewedAt: null, masteryScore: 40, srsState: 'learning' }], now, 1);
    expect(result.overdue).toHaveLength(1); expect(result.recommended).toHaveLength(1);
  });
  it('builds a bounded roadmap and learning value fixture', () => {
    expect(buildRoadmap({ objective: 'travel', dailyMinutes: 30, studyDays: 5, weeks: 8, lessons: [{ id: 'l1', title: 'Airport' }], weakAreas: ['grammar'] }).plannedStudyMinutes).toBe(1200);
    expect(calculateLearningValue(30, 5, 8)).toMatchObject({ plannedSessions: 40, plannedMinutes: 1200, plannedHours: 20 });
  });
});
