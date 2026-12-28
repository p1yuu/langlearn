export type LearningSkill = 'vocabulary' | 'grammar' | 'reading' | 'writing' | 'listening' | 'speaking';

export interface SkillEvidence { skill: LearningSkill; score: number; source: string; observedAt?: string; }
export interface LearningDna { skills: Record<LearningSkill, { score: number | null; sampleCount: number; sources: string[]; dataCompleteness: 'sufficient' | 'insufficient' | 'unknown' }>; recommendedFocus: LearningSkill | null; assessmentWindow: { first: string | null; last: string | null }; }

const SKILLS: LearningSkill[] = ['vocabulary', 'grammar', 'reading', 'writing', 'listening', 'speaking'];

export function buildLearningDna(evidence: SkillEvidence[], minimumSamples = 2): LearningDna {
  const skills = Object.fromEntries(SKILLS.map((skill) => {
    const rows = evidence.filter((item) => item.skill === skill && Number.isFinite(item.score) && item.score >= 0 && item.score <= 100);
    const score = rows.length >= minimumSamples ? Number((rows.reduce((sum, item) => sum + item.score, 0) / rows.length).toFixed(2)) : null;
    return [skill, { score, sampleCount: rows.length, sources: [...new Set(rows.map((item) => item.source))], dataCompleteness: rows.length >= minimumSamples ? 'sufficient' : rows.length ? 'insufficient' : 'unknown' }];
  })) as LearningDna['skills'];
  const known = SKILLS.filter((skill) => skills[skill].score !== null).sort((a, b) => (skills[a].score ?? 101) - (skills[b].score ?? 101));
  const dates = evidence.map((item) => item.observedAt).filter((date): date is string => Boolean(date)).sort();
  return { skills, recommendedFocus: known[0] ?? null, assessmentWindow: { first: dates[0] ?? null, last: dates.at(-1) ?? null } };
}

export type MistakeCategory = 'grammar' | 'vocabulary' | 'word_order' | 'spelling' | 'tense' | 'other';
export interface MistakeObservation { userId: string; category: MistakeCategory; sourceId: string; provider?: string; reviewStatus?: 'unreviewed' | 'reviewed'; correction?: string | null; isCorrect: boolean; }
export function aggregateMistakes(rows: MistakeObservation[], minRepeated = 2) {
  const grouped = new Map<string, MistakeObservation[]>();
  for (const row of rows.filter((item) => !item.isCorrect)) {
    const key = `${row.userId}:${row.category}`;
    grouped.set(key, [...(grouped.get(key) ?? []), row]);
  }
  return [...grouped.values()].map((items) => ({ userId: items[0].userId, category: items[0].category, observationCount: items.length, repeated: items.length >= minRepeated, sourceIds: [...new Set(items.map((item) => item.sourceId))], provider: items.at(-1)?.provider ?? null, reviewStatus: items.every((item) => item.reviewStatus === 'reviewed') ? 'reviewed' : 'unreviewed', correction: items.at(-1)?.correction ?? null, contentGap: items.length >= minRepeated && !items.some((item) => item.correction) }));
}

export function memoryGuardian(cards: { id: string; nextReviewAt: string | null; lastReviewedAt: string | null; masteryScore: number; srsState: string }[], now = new Date(), dailyBudget = 20) {
  const today = now.toISOString().slice(0, 10);
  const overdue = cards.filter((card) => card.nextReviewAt && card.nextReviewAt < now.toISOString());
  const dueToday = cards.filter((card) => card.nextReviewAt?.slice(0, 10) === today);
  const upcoming = cards.filter((card) => card.nextReviewAt && card.nextReviewAt > now.toISOString()).sort((a, b) => String(a.nextReviewAt).localeCompare(String(b.nextReviewAt)));
  const recommended = [...overdue, ...dueToday, ...upcoming].slice(0, Math.max(0, dailyBudget));
  return { overdue, dueToday, upcoming, recommended, note: 'Review dates are schedule outputs, not forgetting probabilities.' };
}

export function buildRoadmap(input: { objective: string; dailyMinutes: number; studyDays: number; weeks: number; lessons: { id: string; title: string; durationMinutes?: number | null }[]; weakAreas: string[]; completedLessonIds?: string[] }) {
  if (input.dailyMinutes < 0 || input.studyDays < 0 || input.weeks < 0) throw new Error('study values cannot be negative');
  const completed = new Set(input.completedLessonIds ?? []);
  const available = input.lessons.filter((lesson) => !completed.has(lesson.id));
  const sessions = input.studyDays * input.weeks;
  const activities = Array.from({ length: sessions }, (_, index) => ({ day: index + 1, lesson: available[index % Math.max(1, available.length)]?.id ?? null, objective: input.objective, review: input.weakAreas[index % Math.max(1, input.weakAreas.length)] ?? null, minutes: input.dailyMinutes }));
  return { objective: input.objective, activities, plannedStudyMinutes: sessions * input.dailyMinutes, plannedStudyHours: sessions * input.dailyMinutes / 60, durationStatus: 'planned', noFluencyGuarantee: true };
}

export function calculateLearningValue(dailyMinutes: number, studyDays: number, weeks: number, actualMinutes?: number) {
  if (![dailyMinutes, studyDays, weeks].every(Number.isFinite) || dailyMinutes < 0 || studyDays < 0 || weeks < 0) throw new Error('invalid study inputs');
  const plannedSessions = studyDays * weeks;
  const plannedMinutes = dailyMinutes * plannedSessions;
  const actualHours = actualMinutes === undefined ? null : actualMinutes / 60;
  return { plannedSessions, plannedMinutes, plannedHours: plannedMinutes / 60, actualHours, completionPercentage: actualMinutes === undefined || plannedMinutes === 0 ? null : Math.min(100, actualMinutes / plannedMinutes * 100), remainingMinutes: actualMinutes === undefined ? null : Math.max(0, plannedMinutes - actualMinutes) };
}

export const CONVERSATION_SCENARIOS = ['airport', 'hotel', 'restaurant', 'shopping', 'job_interview', 'daily_conversation'] as const;
