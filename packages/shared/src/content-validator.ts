import { CEFR_RANK, LEARNING_DOMAINS, type CefrLevel, type ExerciseType, type LearningDomain, type RealWorldScenario } from './constants';

export interface CurriculumExerciseSpec {
  id: string;
  skillArea: LearningDomain;
  exerciseType: ExerciseType;
  prompt: string;
  instruction: string;
  learningObjective: string;
  correctAnswer: string;
  explanation: string;
  cefrLevel: CefrLevel;
  difficulty: number;
  options?: string[];
}

export interface CurriculumContentSpec {
  contentType: 'explanation' | 'dialogue' | 'reading_passage' | 'audio_script' | 'grammar_rule' | 'tip';
  title: string;
  body: string;
  translation?: string | null;
}

export interface CurriculumLessonSpec {
  id: string;
  title: string;
  objective: string;
  domain: LearningDomain;
  cefrLevel: CefrLevel;
  scenarioTag?: RealWorldScenario;
  estimatedMinutes: number;
  minPassScore: number;
  prerequisiteLessonIds: string[];
  contents: CurriculumContentSpec[];
  exercises: CurriculumExerciseSpec[];
}

export interface CurriculumUnitSpec {
  id: string;
  cefrLevel: CefrLevel;
  domain: LearningDomain;
  scenarioTag?: RealWorldScenario;
  title: string;
  description: string;
  learningObjectives: { key: string; title: string; description: string }[];
  prerequisitesSummary: string;
  teachingExplanation: string;
  examples: string[];
  guidedPracticeNotes: string;
  assessmentCriteria: string;
  commonMistakes: string[];
  reviewRecommendations: string;
  minMasteryThreshold: number;
  lessons: CurriculumLessonSpec[];
}

export interface ContentValidationReport {
  passed: boolean;
  totalUnits: number;
  totalLessons: number;
  totalExercises: number;
  errors: string[];
  warnings: string[];
  coverageByCefr: Record<CefrLevel, number>;
  coverageByDomain: Record<string, number>;
  coveredScenarios: string[];
}

const EXPECTED_DIFFICULTY_BAND: Record<CefrLevel, [number, number]> = {
  A1: [1, 2],
  A2: [1, 3],
  B1: [2, 4],
  B2: [3, 5],
  C1: [3, 5],
  C2: [4, 5],
};

function hasCycle(lessonId: string, prereqMap: Map<string, string[]>, visiting = new Set<string>(), visited = new Set<string>()): boolean {
  if (visited.has(lessonId)) return false;
  if (visiting.has(lessonId)) return true;
  visiting.add(lessonId);
  for (const pre of prereqMap.get(lessonId) ?? []) {
    if (hasCycle(pre, prereqMap, visiting, visited)) return true;
  }
  visiting.delete(lessonId);
  visited.add(lessonId);
  return false;
}

export function validateCurriculumCatalog(units: CurriculumUnitSpec[]): ContentValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  const coverageByCefr: Record<CefrLevel, number> = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0, C2: 0 };
  const coverageByDomain: Record<string, number> = {};
  for (const d of LEARNING_DOMAINS) coverageByDomain[d] = 0;
  const scenarioSet = new Set<string>();

  const unitTitles = new Set<string>();
  const lessonMap = new Map<string, CurriculumLessonSpec>();
  const lessonTitles = new Set<string>();
  const exercisePrompts = new Set<string>();
  const objectiveKeys = new Set<string>();

  let totalLessons = 0;
  let totalExercises = 0;

  for (const unit of units) {
    if (unitTitles.has(unit.title.toLowerCase())) {
      errors.push(`Duplicate unit title: "${unit.title}"`);
    }
    unitTitles.add(unit.title.toLowerCase());

    if (!unit.teachingExplanation.trim() || unit.examples.length === 0) {
      errors.push(`Unit "${unit.title}" missing teachingExplanation or examples.`);
    }
    if (!unit.assessmentCriteria.trim() || unit.commonMistakes.length === 0 || !unit.reviewRecommendations.trim()) {
      errors.push(`Unit "${unit.title}" missing assessmentCriteria, commonMistakes, or reviewRecommendations.`);
    }
    if (unit.learningObjectives.length === 0) {
      errors.push(`Unit "${unit.title}" has no learningObjectives.`);
    }
    for (const obj of unit.learningObjectives) {
      objectiveKeys.add(obj.key);
    }

    coverageByCefr[unit.cefrLevel] += 1;
    coverageByDomain[unit.domain] = (coverageByDomain[unit.domain] ?? 0) + 1;
    if (unit.scenarioTag) scenarioSet.add(unit.scenarioTag);

    for (const lesson of unit.lessons) {
      totalLessons += 1;
      if (lessonMap.has(lesson.id)) {
        errors.push(`Duplicate lesson ID: "${lesson.id}"`);
      }
      lessonMap.set(lesson.id, lesson);

      if (lessonTitles.has(lesson.title.toLowerCase())) {
        errors.push(`Duplicate lesson title: "${lesson.title}"`);
      }
      lessonTitles.add(lesson.title.toLowerCase());

      if (lesson.scenarioTag) scenarioSet.add(lesson.scenarioTag);
      if (lesson.contents.length === 0) {
        errors.push(`Lesson "${lesson.title}" has no teaching content.`);
      }
      if (lesson.exercises.length === 0) {
        errors.push(`Lesson "${lesson.title}" has no exercises.`);
      }

      const [minD, maxD] = EXPECTED_DIFFICULTY_BAND[lesson.cefrLevel];

      for (const ex of lesson.exercises) {
        totalExercises += 1;
        const promptNorm = ex.prompt.trim().toLowerCase();
        if (exercisePrompts.has(promptNorm)) {
          errors.push(`Duplicate exercise prompt detected: "${ex.prompt.slice(0, 50)}..."`);
        }
        exercisePrompts.add(promptNorm);

        if (!ex.correctAnswer.trim() || !ex.explanation.trim()) {
          errors.push(`Exercise "${ex.id}" missing correctAnswer or explanation.`);
        }
        if (!objectiveKeys.has(ex.learningObjective)) {
          warnings.push(`Exercise "${ex.id}" references objective "${ex.learningObjective}" not declared in unit.`);
        }
        if (ex.difficulty < minD || ex.difficulty > maxD) {
          errors.push(
            `Exercise "${ex.id}" difficulty ${ex.difficulty} is inconsistent with CEFR ${lesson.cefrLevel} (${minD}-${maxD}).`
          );
        }
        if (ex.exerciseType === 'multiple_choice' || ex.exerciseType === 'listening_comprehension') {
          if (!ex.options || ex.options.length < 2) {
            errors.push(`Exercise "${ex.id}" (${ex.exerciseType}) must have at least 2 options.`);
          } else {
            const matches = ex.options.filter(
              (o) => o.trim().toLowerCase() === ex.correctAnswer.trim().toLowerCase()
            );
            if (matches.length !== 1) {
              errors.push(
                `Exercise "${ex.id}" answer-key mismatch: expected exactly 1 option matching "${ex.correctAnswer}", found ${matches.length}.`
              );
            }
          }
        }
      }
    }
  }

  // Validate prerequisite references, cycles, and CEFR progression
  const prereqMap = new Map<string, string[]>();
  for (const [id, lesson] of lessonMap.entries()) {
    prereqMap.set(id, lesson.prerequisiteLessonIds);
    for (const preId of lesson.prerequisiteLessonIds) {
      const pre = lessonMap.get(preId);
      if (!pre) {
        errors.push(`Lesson "${lesson.title}" references missing prerequisite "${preId}".`);
      } else if (CEFR_RANK[pre.cefrLevel] > CEFR_RANK[lesson.cefrLevel]) {
        errors.push(
          `Lesson "${lesson.title}" (${lesson.cefrLevel}) has higher-level prerequisite "${pre.title}" (${pre.cefrLevel}).`
        );
      }
    }
  }
  for (const id of lessonMap.keys()) {
    if (hasCycle(id, prereqMap)) {
      errors.push(`Circular prerequisite detected involving lesson "${id}".`);
      break;
    }
  }

  return {
    passed: errors.length === 0,
    totalUnits: units.length,
    totalLessons,
    totalExercises,
    errors,
    warnings,
    coverageByCefr,
    coverageByDomain,
    coveredScenarios: Array.from(scenarioSet),
  };
}
