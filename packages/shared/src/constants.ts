export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

export const CEFR_RANK: Record<CefrLevel, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
};

export const SUPPORTED_LANGUAGES = ['en', 'de', 'es', 'fr', 'tr', 'ar'] as const;
export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number];

export interface LanguageMetadata {
  code: LanguageCode;
  name: string;
  nativeName: string;
  isInterfaceSupported: boolean;
  isLearningSupported: boolean;
  contentStatus: 'full' | 'partial' | 'ai_dynamic' | 'coming_soon';
  availableLevels: CefrLevel[];
}

export const LANGUAGE_CATALOG: Record<LanguageCode, LanguageMetadata> = {
  en: {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    isInterfaceSupported: true,
    isLearningSupported: true,
    contentStatus: 'full',
    availableLevels: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
  },
  de: {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    isInterfaceSupported: true,
    isLearningSupported: true,
    contentStatus: 'partial',
    availableLevels: ['A1', 'A2', 'B1', 'B2'],
  },
  es: {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    isInterfaceSupported: true,
    isLearningSupported: true,
    contentStatus: 'partial',
    availableLevels: ['A1', 'A2', 'B1', 'B2'],
  },
  fr: {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    isInterfaceSupported: true,
    isLearningSupported: true,
    contentStatus: 'partial',
    availableLevels: ['A1', 'A2', 'B1'],
  },
  tr: {
    code: 'tr',
    name: 'Turkish',
    nativeName: 'Türkçe',
    isInterfaceSupported: true,
    isLearningSupported: true,
    contentStatus: 'ai_dynamic',
    availableLevels: ['A1', 'A2', 'B1'],
  },
  ar: {
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    isInterfaceSupported: true,
    isLearningSupported: false,
    contentStatus: 'coming_soon',
    availableLevels: ['A1'],
  },
};

export const LEARNING_DOMAINS = [
  'grammar',
  'vocabulary',
  'reading',
  'listening',
  'writing',
  'speaking',
  'pronunciation',
  'functional_communication',
  'academic_english',
  'business_english',
  'exam_prep',
] as const;
export type LearningDomain = (typeof LEARNING_DOMAINS)[number];

export type SkillArea = LearningDomain;

export const REAL_WORLD_SCENARIOS = [
  'introducing_yourself',
  'shopping_ordering_food',
  'traveling_airports',
  'hotels_reservations',
  'job_interviews',
  'workplace_communication',
  'meetings_presentations',
  'negotiations',
  'customer_support',
  'university_life',
  'academic_discussions',
  'professional_emails',
  'everyday_conversations',
] as const;
export type RealWorldScenario = (typeof REAL_WORLD_SCENARIOS)[number];

export type ExerciseType =
  | 'multiple_choice'
  | 'fill_blank'
  | 'translate'
  | 'sentence_order'
  | 'word_ordering'
  | 'sentence_construction'
  | 'sentence_transformation'
  | 'error_correction'
  | 'reading_comprehension'
  | 'listening_comprehension'
  | 'vocabulary_recall'
  | 'contextual_vocabulary'
  | 'grammar_application'
  | 'short_writing'
  | 'long_form_writing'
  | 'conversation_response'
  | 'open_ended'
  | 'writing_prompt'
  | 'speaking_prompt';

export function scoreToCefr(score: number): CefrLevel {
  if (score >= 90) return 'C2';
  if (score >= 78) return 'C1';
  if (score >= 64) return 'B2';
  if (score >= 48) return 'B1';
  if (score >= 30) return 'A2';
  return 'A1';
}

export function nextCefrLevel(level: CefrLevel): CefrLevel {
  const idx = CEFR_LEVELS.indexOf(level);
  if (idx < 0 || idx >= CEFR_LEVELS.length - 1) return 'C2';
  return CEFR_LEVELS[idx + 1];
}
