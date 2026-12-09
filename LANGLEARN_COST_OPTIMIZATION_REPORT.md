# LangLearn V1.1 — Cost & Performance Optimization Report

## 1. Deterministic-First Architecture (Zero LLM Cost)

- **Objective Exercise Grading (`answer-evaluate` + `grading.ts`):** `multiple_choice`, `fill_blank`, `sentence_order`, `error_correction`, `vocabulary_recall`, `reading_comprehension`, and `listening_comprehension` are graded deterministically on the server with normalized comparison and minor-typo detection—consuming **0 LLM tokens** and **0 daily AI quota**.
- **Spaced Repetition (`vocabulary-review` + `srs.ts`):** FSRS-inspired scheduling runs deterministically in application/DB logic with **0 LLM calls**.
- **Mastery & Recommendations (`adaptive.ts` + `recommendations-sync`):** Skill mastery, adaptive difficulty, and daily recommendations are computed deterministically from PostgreSQL rows.

## 2. AI Context & Caching Optimizations

- **Compact Context (`buildCompactStudentContext`):** Sends only CEFR level, top 4 weak areas, last 3 mistakes, and rolling `context_summary` + last 6 messages (`ai-tutor`) instead of full conversation/lesson history.
- **Lesson Content Caching (`lesson-generate`):** Reuses persisted `lesson_content` and `exercises` on repeat opens (`cached: true`), avoiding duplicate AI generation.
- **Cost & Token Observability:** `ai_messages.estimated_cost_usd`, `ai_messages.prompt_version`, and `usage_limits.monthly_estimated_cost_usd` (`log_ai_cost` RPC) track per-user spend.
