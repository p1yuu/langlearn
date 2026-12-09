# LangLearn V1 — End-to-End Test Report

**Test Date:** 2026-12-09  
**Post-Fix Verification:** All commands below were executed **after** applying all audit fixes and resetting PostgreSQL with migration `20261209001000`.

## Actual Commands & Observed Results

| Command | Result | Details |
| --- | --- | --- |
| `npx supabase db reset` | **PASSED (0)** | Applied all 10 migrations + `seed.sql` cleanly on PostgreSQL 17.12 |
| `npm run typecheck` | **PASSED (0)** | `tsc --noEmit` passed in `packages/shared` and `apps/mobile` |
| `npm run lint` | **PASSED (0)** | `expo lint`: 0 errors, 1 warning (`require()` in Jest mock) |
| `npm run test:shared` | **PASSED (0)** | 4/4 tests passed (CEFR, catalog, i18n, Zod schemas) |
| `npm run test:mobile` | **PASSED (0)** | 2/2 tests passed (`WelcomeScreen` locale switch & nav, `LoginScreen` validation) |
| `npm run test:db` | **PASSED (0)** | Live Auth + `handle_new_user` + cross-user RLS + `usage_limits` lock + `record_lesson_completion` RPC |
| `npm run test:functions` | **PASSED (0)** | Live 401 check + all 6 Edge Functions E2E in `AI_PROVIDER=mock` mode |
| `node scripts/test-adversarial-e2e.mjs` | **PASSED (0)** | All 7 journeys + `placement_questions_public` + language switch + cross-user 403 + weak-area resolution + `first_lesson` achievement + `429 QUOTA_EXCEEDED` + prompt-injection safety |
| `npx expo export --platform android` | **PASSED (0)** | Bundled 1,347 modules + Hermes `.hbc` (4.2 MB) + WebP asset |

## Failed Tests
- **Initial Audit:** `expo lint` was unconfigured and surfaced 9 warnings (now 0 errors, 1 test-mock warning).
- **Post-Fix:** **0 failed tests** across all automated suites.

## User Journeys Verified (Mock AI Mode)
1. **New user registration → onboarding → first lesson:** Verified (`handle_new_user` + language selection + switching `de` → `en`).
2. **Placement test → personalized curriculum:** Verified (`placement_questions_public` → `placement-assess` → `curriculum-generate`).
3. **Lesson start → successful completion:** Verified (`lesson-generate` → `record_lesson_completion` → `first_lesson` achievement).
4. **Exercise submission → AI feedback & adaptive weak areas:** Verified (`answer-evaluate` wrong creates weak area; right resolves it).
5. **AI conversation → persisted history:** Verified (`ai-tutor` creates `ai_conversations` and `ai_messages`).
6. **Progress update → dashboard:** Verified (`learning_streaks` XP, streak, and lesson count updated atomically).
7. **Subscription & quota enforcement:** Verified (`daily_ai_requests_limit = 2` blocks 3rd call with `429 QUOTA_EXCEEDED`).
