# LangLearn V1 — AI Teaching Engine Documentation

## 1. Architecture Overview

All AI operations execute **strictly server-side** inside Supabase Edge Functions (`supabase/functions/_shared/ai-provider.ts`). No LLM API keys are ever bundled into or transmitted to the mobile application.

### Supported Providers (via `AI_PROVIDER` env var)
- `mock` (default for local dev/testing — zero external credentials required)
- `openai` (`OPENAI_API_KEY`)
- `anthropic` (`ANTHROPIC_API_KEY`)
- `gemini` (`GEMINI_API_KEY`)

## 2. Reliability & Validation Pipeline

Every AI call passes through `runValidatedAiTask(schema, req)`:
1. **Timeout Protection:** `AbortController` enforces `AI_TIMEOUT_MS` (default 25,000 ms).
2. **Retry Policy:** Transient `TIMEOUT`, `RATE_LIMIT`, and 5xx `PROVIDER_ERROR` failures retry up to `AI_MAX_RETRIES` times.
3. **JSON Extraction & Zod Validation:** Raw output is parsed and validated against strict Zod schemas (`_shared/ai-schemas.ts`). Malformed responses are rejected and never written to PostgreSQL.
4. **No Arbitrary DB Writes:** Edge Functions map validated JSON fields explicitly into parameterized Supabase queries scoped to `auth.user.id`.

## 3. Core AI Capabilities & Endpoints

| Edge Function | Purpose | Schema |
| --- | --- | --- |
| `POST /functions/v1/placement-assess` | Evaluates A1–C2 grammar, vocabulary, reading, writing; distinguishes `estimatedLevel` from `verifiedLevel` | `PlacementAssessmentResultSchema` |
| `POST /functions/v1/curriculum-generate` | Generates personalized `learning_paths`, `learning_modules`, and `lessons` from level, goal, time, and `user_weak_areas` | `GeneratedCurriculumSchema` |
| `POST /functions/v1/lesson-generate` | Generates or returns cached `lesson_content`, `exercises`, `exercise_options`, and `vocabulary` | `GeneratedLessonPayloadSchema` |
| `POST /functions/v1/answer-evaluate` | Evaluates learner answers against `learning_objective`, classifies `errorSeverity` (`none`, `minor`, `major`), updates `user_weak_areas` | `AnswerEvaluationSchema` |
| `POST /functions/v1/ai-tutor` | Context-aware conversational tutor (`tutor`, `grammar_help`, `conversation_practice`) adapted to CEFR level | `AiTutorReplySchema` |
| `GET /functions/v1/account-usage` | Returns user's subscription tier and daily/monthly AI usage quota | — |
