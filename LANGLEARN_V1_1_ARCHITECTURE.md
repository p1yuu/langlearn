# LangLearn V1.1 — Intelligent Learning Engine Architecture

LangLearn V1.1 extends the V1 foundation (`packages/shared`, `apps/mobile`, `supabase/`) without rebuilding or breaking existing infrastructure.

## Core V1.1 Subsystems

1. **Deterministic Business Logic (`packages/shared/src/`):**
   - `adaptive.ts` — Explainable skill & objective mastery model, time decay, adaptive difficulty (`1..5`), and Progress Intelligence.
   - `srs.ts` — FSRS-inspired spaced repetition scheduler (`new`, `learning`, `review`, `mature`, `forgotten`) with active-recall gating.
   - `grading.ts` — Zero-LLM-cost deterministic grader for objective exercise types (`multiple_choice`, `fill_blank`, `sentence_order`, `error_correction`, `vocabulary_recall`, `reading_comprehension`, `listening_comprehension`).
2. **Additive PostgreSQL Extensions (`supabase/migrations/20261209001100`–`001300`):**
   - Extended `learning_goals` (`pathway_type`, `exam_disclaimer`), `vocabulary`, `user_vocabulary`, `ai_conversations` (`context_summary`), `ai_messages` (`estimated_cost_usd`, `prompt_version`), `usage_limits` (`monthly_estimated_cost_usd`), `lessons`, and `exercises`.
   - Added `learning_objectives`, `skill_mastery`, `student_mistakes`, `vocabulary_review_history`, `learning_recommendations`, `curriculum_units`, `lesson_prerequisites`, `writing_submissions`, `writing_evaluations`, and `speaking_sessions`.
   - Added `exercises_public` and `exercise_options_public` views so hidden answer keys and rubrics are never exposed to clients.
3. **Server-Side AI & Learning Services (`supabase/functions/`):**
   - Upgraded `ai-tutor` (AI Teacher 2.0), `answer-evaluate` (deterministic + AI hybrid + adaptive mastery), and `lesson-generate` (catalog + personal lessons).
   - Added `vocabulary-review`, `writing-evaluate`, `speaking-evaluate`, and `recommendations-sync`.
4. **Integrated Mobile Experience (`apps/mobile/app/`):**
   - Upgraded `home.tsx`, `learn.tsx`, `tutor.tsx`, and `progress.tsx`.
   - Added `practice/vocabulary.tsx`, `practice/writing.tsx`, and `practice/speaking.tsx`.
