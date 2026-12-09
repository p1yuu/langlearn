# LangLearn V1 — Test Report

**Test Date:** 2026-12-09  
**Environment:** Windows 11, Node.js v25.7.0, Docker 29.9.1, Supabase CLI v3.5.0 (PostgreSQL 17.12, Deno Edge Runtime v2.1.4)

## Executed Test Suites & Observed Results

| Suite | Command | Result | Scope Verified |
| --- | --- | --- | --- |
| **TypeScript Typecheck** | `npm run typecheck` | **PASSED (0 errors)** | `packages/shared` and `apps/mobile` (`tsc --noEmit`) |
| **Shared Domain Unit Tests** | `npm run test:shared` | **PASSED (4/4 tests)** | CEFR mapping, 5-language catalog, interface i18n separation, Zod AI schemas |
| **Mobile UI & Navigation Tests** | `npm run test:mobile` | **PASSED (2/2 tests)** | WelcomeScreen rendering, independent locale switching, navigation push, LoginScreen form validation |
| **Database & RLS Integration Tests** | `npm run test:db` | **PASSED (all assertions)** | Live PostgreSQL 17, 5 seeded languages, `handle_new_user()` bootstrap, cross-user RLS isolation, catalog write protection, `usage_limits` tamper protection, `record_lesson_completion` RPC ownership & atomic XP/streak |
| **Edge Functions & AI E2E Tests** | `npm run test:functions` | **PASSED (all assertions)** | Live Deno Edge Runtime: 401 unauth rejection, `placement-assess`, `curriculum-generate`, `lesson-generate`, `answer-evaluate` (correct & incorrect), `ai-tutor`, `account-usage` quota increment in Mock AI mode |

## Notes on Test Execution
- Mobile tests run with mocked `expo-secure-store`, `expo-speech`, and `expo-router` navigation spies.
- Edge Function E2E tests ran in `AI_PROVIDER=mock` mode (no external LLM API key configured in this environment).
- `npm run lint` (`expo lint`) and native iOS/Android device builds (`eas build`) were not executed in this environment.
