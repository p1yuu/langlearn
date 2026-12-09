import { z } from 'zod';
import { CEFR_LEVELS, SUPPORTED_LANGUAGES } from './constants';

export const CefrLevelSchema = z.enum(CEFR_LEVELS);
export const LanguageCodeSchema = z.enum(SUPPORTED_LANGUAGES);

export const SkillAreaSchema = z.enum([
  'vocabulary',
  'grammar',
  'reading',
  'listening',
  'writing',
  'speaking',
]);

export const ExerciseTypeSchema = z.enum([
  'multiple_choice',
  'fill_blank',
  'translate',
  'sentence_order',
  'writing_prompt',
  'speaking_prompt',
  'listening_comprehension',
]);

// A. Placement Assessment AI Result Schema
export const PlacementSkillBreakdownSchema = z.object({
  grammar: z.number().min(0).max(100),
  vocabulary: z.number().min(0).max(100),
  reading: z.number().min(0).max(100),
  writing: z.number().min(0).max(100),
});

export const PlacementAssessmentResultSchema = z.object({
  estimatedLevel: CefrLevelSchema,
  verifiedLevel: CefrLevelSchema.nullable(),
  overallScore: z.number().min(0).max(100),
  skillScores: PlacementSkillBreakdownSchema,
  strengths: z.array(z.string().min(1)).min(1).max(5),
  weaknesses: z.array(z.string().min(1)).min(1).max(5),
  recommendedDailyMinutes: z.number().int().min(5).max(120),
  summary: z.string().min(10),
  questionEvaluations: z
    .array(
      z.object({
        questionId: z.string(),
        isCorrect: z.boolean(),
        score: z.number().min(0).max(100),
        feedback: z.string().min(1),
      })
    )
    .optional(),
});
export type PlacementAssessmentResult = z.infer<typeof PlacementAssessmentResultSchema>;

// B. Personalized Curriculum AI Schema
export const GeneratedLessonStubSchema = z.object({
  title: z.string().min(3).max(180),
  objective: z.string().min(5).max(500),
  lessonType: z.enum(['vocabulary', 'grammar', 'reading', 'listening', 'writing', 'speaking', 'mixed']),
  estimatedMinutes: z.number().int().min(3).max(60),
});

export const GeneratedModuleSchema = z.object({
  title: z.string().min(3).max(180),
  objective: z.string().min(5).max(500),
  levelCode: CefrLevelSchema,
  lessons: z.array(GeneratedLessonStubSchema).min(2).max(6),
});

export const GeneratedCurriculumSchema = z.object({
  pathTitle: z.string().min(3).max(180),
  pathDescription: z.string().min(10).max(800),
  targetLevel: CefrLevelSchema,
  focusAreas: z.array(z.string().min(2)).min(1).max(6),
  modules: z.array(GeneratedModuleSchema).min(2).max(6),
});
export type GeneratedCurriculum = z.infer<typeof GeneratedCurriculumSchema>;

// C. Lesson & Exercise Generation Schema
export const GeneratedLessonContentSchema = z.object({
  contentType: z.enum(['explanation', 'dialogue', 'reading_passage', 'audio_script', 'grammar_rule', 'tip']),
  title: z.string().min(2).max(180),
  body: z.string().min(10),
  translation: z.string().nullable().optional(),
});

export const GeneratedExerciseSchema = z.object({
  skillArea: SkillAreaSchema,
  exerciseType: ExerciseTypeSchema,
  prompt: z.string().min(5),
  instruction: z.string().min(3),
  learningObjective: z.string().min(5),
  correctAnswer: z.string().min(1),
  explanation: z.string().min(5),
  difficulty: z.number().int().min(1).max(5),
  options: z.array(z.string().min(1)).optional(),
});

export const GeneratedLessonPayloadSchema = z.object({
  title: z.string().min(3).max(180),
  objective: z.string().min(5),
  contents: z.array(GeneratedLessonContentSchema).min(1).max(6),
  exercises: z.array(GeneratedExerciseSchema).min(3).max(8),
  vocabulary: z
    .array(
      z.object({
        term: z.string().min(1),
        translationEn: z.string().min(1),
        partOfSpeech: z.string().min(1),
        exampleSentence: z.string().min(3),
        exampleTranslation: z.string().min(3),
      })
    )
    .max(10)
    .optional(),
});
export type GeneratedLessonPayload = z.infer<typeof GeneratedLessonPayloadSchema>;

// D. Answer Evaluation AI Schema
export const AnswerEvaluationSchema = z.object({
  isCorrect: z.boolean(),
  score: z.number().min(0).max(100),
  errorSeverity: z.enum(['none', 'minor', 'major']),
  correctedAnswer: z.string().min(1),
  explanation: z.string().min(5),
  grammarNotes: z.array(z.string()).max(4).default([]),
  weakTopicKey: z.string().nullable().optional(),
  weakTopicLabel: z.string().nullable().optional(),
  encouragement: z.string().min(3),
});
export type AnswerEvaluation = z.infer<typeof AnswerEvaluationSchema>;

// E. AI Tutor / AI Teacher 2.0 Reply Schema
export const TeachingModeSchema = z.enum([
  'tutor',
  'grammar_help',
  'conversation_practice',
  'explain',
  'practice',
  'conversation',
  'grammar',
  'vocabulary',
  'revision',
  'exam_prep',
]);
export type TeachingMode = z.infer<typeof TeachingModeSchema>;

export const MistakeBreakdownSchema = z.object({
  exactError: z.string().min(1),
  whyIncorrect: z.string().min(1),
  correctedVersion: z.string().min(1),
  underlyingRule: z.string().min(1),
  newExample: z.string().min(1),
  verificationQuestion: z.string().min(1),
});

export const AiTutorReplySchema = z.object({
  reply: z.string().min(1),
  teachingMode: TeachingModeSchema.optional(),
  socraticHint: z.string().nullable().optional(),
  correctedUserMessage: z.string().nullable().optional(),
  mistakeBreakdown: MistakeBreakdownSchema.nullable().optional(),
  grammarTip: z.string().nullable().optional(),
  vocabularyHighlights: z
    .array(
      z.object({
        term: z.string().min(1),
        meaning: z.string().min(1),
        example: z.string().min(1),
      })
    )
    .max(5)
    .default([]),
  followUpQuestion: z.string().nullable().optional(),
  updatedContextSummary: z.string().nullable().optional(),
});
export type AiTutorReply = z.infer<typeof AiTutorReplySchema>;

// F. Writing Intelligence Evaluation Schema
export const WritingTaskTypeSchema = z.enum([
  'short_message',
  'paragraph',
  'email',
  'essay',
  'description',
  'opinion',
  'academic',
]);
export type WritingTaskType = z.infer<typeof WritingTaskTypeSchema>;

export const WritingEvaluationSchema = z.object({
  originalSubmission: z.string().min(1),
  correctedVersion: z.string().min(1),
  errors: z.array(
    z.object({
      originalFragment: z.string().min(1),
      correction: z.string().min(1),
      category: z.enum(['grammar', 'vocabulary', 'structure', 'coherence', 'naturalness', 'spelling']),
      explanation: z.string().min(3),
    })
  ),
  suggestions: z.array(z.string().min(3)).min(1).max(6),
  estimatedCefr: CefrLevelSchema,
  scores: z.object({
    overall: z.number().min(0).max(100),
    grammar: z.number().min(0).max(100),
    vocabulary: z.number().min(0).max(100),
    coherence: z.number().min(0).max(100),
    taskCompletion: z.number().min(0).max(100),
  }),
  followUpExercise: z.object({
    prompt: z.string().min(5),
    focusArea: z.string().min(2),
  }),
  isAutomatedEstimate: z.literal(true),
});
export type WritingEvaluation = z.infer<typeof WritingEvaluationSchema>;

// G. Speaking Intelligence Evaluation Schema
export const SpeakingEvaluationSchema = z.object({
  transcript: z.string().min(1),
  transcriptionConfidence: z.number().min(0).max(1),
  sttProvider: z.string().min(1),
  phonemeAccuracySupported: z.boolean(),
  scores: z.object({
    fluency: z.number().min(0).max(100),
    grammar: z.number().min(0).max(100),
    vocabulary: z.number().min(0).max(100),
  }),
  pronunciationFeedback: z.string().min(5),
  correctedSentence: z.string().min(1),
  contextualFeedback: z.string().min(5),
});
export type SpeakingEvaluation = z.infer<typeof SpeakingEvaluationSchema>;
