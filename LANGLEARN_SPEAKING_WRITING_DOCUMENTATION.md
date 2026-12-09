# LangLearn V1.1 — Speaking & Writing Intelligence Documentation

## 1. Writing Intelligence (`writing-evaluate` + `app/practice/writing.tsx`)

- **Supported Task Types:** `short_message`, `paragraph`, `email`, `essay`, `description`, `opinion`, `academic`.
- **Persistence:** `writing_submissions` + `writing_evaluations` (RLS-protected).
- **Evaluation Output (`WritingEvaluationSchema`):**
  1. `originalSubmission`
  2. `correctedVersion`
  3. `errors[]` (`originalFragment`, `correction`, `category`, `explanation`)
  4. `suggestions[]`
  5. `estimatedCefr` + `isAutomatedEstimate: true` (explicitly distinguished from official CEFR certification)
  6. `scores` (`overall`, `grammar`, `vocabulary`, `coherence`, `taskCompletion`)
  7. `followUpExercise` (`prompt`, `focusArea`)
- Updates `skill_mastery` (`writing`) and refreshes `learning_recommendations`.

## 2. Speaking Intelligence (`speaking-evaluate` + `app/practice/speaking.tsx`)

- **STT Provider Abstraction:** `STT_PROVIDER=mock` (default) or `openai_whisper` (`whisper-1` when `OPENAI_API_KEY` and audio are provided).
- **Honest Capability Boundaries:**
  - Separates `transcriptionConfidence` (`0..1`) from language proficiency (`fluency`, `grammar`, `vocabulary`).
  - Sets `phonemeAccuracySupported: false` unless a phoneme-level pronunciation provider is integrated—never fabricating phoneme accuracy.
- **Persistence:** `speaking_sessions` (RLS-protected) + `skill_mastery` (`speaking`).
