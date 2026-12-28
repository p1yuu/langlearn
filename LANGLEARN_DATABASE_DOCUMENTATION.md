# LangLearn V1 — Database Documentation

## 1. Overview

The database runs on **PostgreSQL 17** managed via **Supabase Migrations** (`supabase/migrations/`). Every table uses `UUID` primary keys (`gen_random_uuid()`), explicit foreign keys, `created_at` / `updated_at` timestamps with `set_updated_at()` triggers, and strict **Row Level Security (RLS)**.

## 2. Migrations (Ordered & Reversible)

| Order | Migration File | Purpose |
| --- | --- | --- |
| 1 | `20261209000100_extensions_and_helpers.sql` | Enables `pgcrypto` and `set_updated_at()` trigger function |
| 2 | `20261209000200_reference_catalog_tables.sql` | `languages`, `language_levels`, `learning_goals`, `achievements` |
| 3 | `20261209000300_user_profiles_and_preferences.sql` | `profiles`, `user_language_profiles`, `learning_streaks`, `user_achievements` |
| 4 | `20261209000400_placement_assessments.sql` | `placement_tests`, `placement_questions`, `placement_answers` |
| 5 | `20261209000500_curriculum_lessons_exercises.sql` | `learning_paths`, `learning_modules`, `lessons`, `lesson_content`, `exercises`, `exercise_options`, `user_lesson_progress`, `exercise_attempts` |
| 6 | `20261209000600_vocabulary_and_adaptive_learning.sql` | `vocabulary`, `user_vocabulary`, `user_weak_areas` |
| 7 | `20261209000700_ai_tutor_subscriptions_quotas.sql` | `ai_conversations`, `ai_messages`, `subscriptions`, `usage_limits` |
| 8 | `20261209000800_rls_policies_and_auth_bootstrap.sql` | `handle_new_user()` trigger, `is_lesson_owner()`, RLS enablement & policies |
| 9 | `20261209000900_progress_and_quota_rpcs.sql` | Atomic `record_lesson_completion()` and `consume_ai_quota()` RPCs |
| 10 | `20261209001000_security_and_achievements_fixes.sql` | Security fixes, achievement awarding, and hardened progress RPCs |
| 11 | `20261209001100_v1_1_adaptive_and_srs.sql` | Skill mastery, weak areas, FSRS-style spaced repetition, and recommendations |
| 12 | `20261209001200_v1_1_curriculum_speaking_writing.sql` | Expanded curriculum plus writing and speaking persistence |
| 13 | `20261209001300_v1_1_rls_and_rpcs.sql` | RLS and atomic RPC coverage for adaptive, writing, and speaking data |
| 14 | `20261209001400_v1_2_global_curriculum_and_content.sql` | Global A1–C2 catalog curriculum, content, prerequisites, and mastery gates |

Reversible rollback SQL is provided in `supabase/migrations_down/rollback_all.sql`.

For backup and recovery procedures, see `LANGLEARN_DEPLOYMENT_GUIDE.md` section 3. Local backup/restore is a verification activity; hosted backup retention and point-in-time recovery must be configured and signed off in the production Supabase project.

## 3. Domain Separation & RLS Model

- **Administrative / Catalog Tables** (`languages`, `language_levels`, `learning_goals`, `achievements`, `placement_questions`, `vocabulary`):
  - Read-only (`SELECT`) for clients; `INSERT`/`UPDATE`/`DELETE` restricted to `service_role`.
- **User-Sensitive Tables** (`profiles`, `user_language_profiles`, `learning_streaks`, `user_achievements`, `placement_tests`, `placement_answers`, `learning_paths`, `learning_modules`, `lessons`, `lesson_content`, `exercises`, `exercise_options`, `user_lesson_progress`, `exercise_attempts`, `user_vocabulary`, `user_weak_areas`, `ai_conversations`, `ai_messages`):
  - Strictly scoped to `auth.uid() = user_id` (or `is_lesson_owner(lesson_id, auth.uid())` for child tables).
- **Quota & Billing Tables** (`subscriptions`, `usage_limits`):
  - Users can `SELECT` their own rows; mutations are restricted to `service_role` and `consume_ai_quota()`.

## 4. Seed Data (`supabase/seed.sql`)

Idempotent seed data provides:
- 5 languages (`en`, `de`, `es`, `fr`, `tr`) with honest `content_status` and `available_levels`.
- 6 CEFR levels (`A1`–`C2`).
- 5 learning goals (`daily_conversation`, `career`, `travel`, `academic`, `relocation`).
- 6 achievements (`first_lesson`, `lessons_5`, `streak_3`, `streak_7`, `placement_verified`, `tutor_chat_5`).
- Sample A1–C1 `placement_questions` and starter `vocabulary` across all 5 languages.
