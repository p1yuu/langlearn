# LangLearn V1 — Independent Verification Audit

**Audit Date:** 2026-12-09  
**Method:** Direct inspection of source files, PostgreSQL 17 system catalogs, Deno Edge Runtime, Expo Android Metro bundler, and adversarial E2E execution.

## 1. Repository & Dependency Verification
- **Git Working Tree:** Verified clean initial commit (`82b762e`) containing 132 files; legacy `3d/` binaries and `concept-art/` preserved locally and excluded via `.gitignore`.
- **Dependencies:** `@langlearn/shared`, `apps/mobile` (Expo SDK 58, React 19.3.1, RN 0.88.2, Expo Router, TanStack Query, Zustand, React Hook Form, Zod), and Jest test runners resolved without version conflicts.
- **Linting:** Initial audit found ESLint was unconfigured in `apps/mobile`; `npx expo lint` configured ESLint and surfaced 9 warnings, 8 of which were fixed (0 errors, 1 test-mock `require()` warning remaining).

## 2. Database Verification (Live PostgreSQL 17)
- **Tables & RLS:** Verified via `pg_tables` that all **26 tables** exist in `public` and all **26 have `rowsecurity = true`**.
- **Seed Integrity:** Verified 5 languages, 6 CEFR levels (`A1`–`C2`), 5 learning goals, 6 achievements, 18 placement questions, and 7 starter vocabulary entries.
- **Defects Found & Fixed During Audit:**
  1. `placement_questions` previously allowed authenticated `SELECT *` (exposing `correct_answer` and `rubric`). **Fixed** in `20261209001000_security_and_achievements_fixes.sql` by revoking direct `authenticated` `SELECT` and exposing `public.placement_questions_public` view without answers/rubrics.
  2. `record_lesson_completion` RPC did not unlock `user_achievements`. **Fixed** to atomically unlock `lessons` and `streak` achievements when thresholds are met.

## 3. AI Engine & Edge Functions Verification
- **Verified Live:** All 6 functions (`placement-assess`, `curriculum-generate`, `lesson-generate`, `answer-evaluate`, `ai-tutor`, `account-usage`) executed against live Deno Edge Runtime v2.1.4 and PostgreSQL 17.
- **Mock vs. Real Provider Distinction:**
  - `AI_PROVIDER=mock` is **fully verified** end-to-end (including Zod schema validation, DB persistence, quota consumption, and error handling).
  - External LLM providers (`openai`, `anthropic`, `gemini`) are implemented in `supabase/functions/_shared/ai-provider.ts` with `AbortController` timeouts and retries, **but were NOT executed against live external APIs** because no external API keys are present in this environment.
- **Defect Found & Fixed:** `answer-evaluate` now marks matching `user_weak_areas` as `resolved = true` when a learner answers correctly.

## 4. Mobile & Android Bundle Verification
- **Android Bundle:** `npx expo export --platform android` compiled **1,347 modules** into Hermes bytecode (`entry-*.hbc`, 4.2 MB) including `assets/tutor-lyra.webp` (21 KB) with exit code `0`.
- **Defects Found & Fixed:**
  1. `saveOnboardingSelection` in `apps/mobile/src/lib/api.ts` did not deactivate previous `user_language_profiles` rows when switching languages. **Fixed**.
  2. `apps/mobile/app/lesson/[id].tsx` and `apps/mobile/app/(tabs)/learn.tsx` swallowed errors on answer evaluation, lesson completion, and curriculum regeneration. **Fixed** with explicit error states and alerts.
  3. `apps/mobile/app/(tabs)/home.tsx` did not hydrate `useAppStore` (`activeLanguageCode`, `interfaceLocale`, `dailyGoalMinutes`, `estimatedLevel`) from PostgreSQL on reload. **Fixed**.
- **Limitation:** Interactive verification was completed on the Android `lang_avd` emulator with the current APK and Metro bundle, including microphone permission and recording. A physical handset and iOS simulator were not available in this environment.
