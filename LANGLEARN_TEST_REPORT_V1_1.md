# LangLearn V1.1 — Test Report

**Test Date:** 2026-12-09  
**Environment:** PostgreSQL 17.12, Deno Edge Runtime v2.1.4, Node v25.7.0, Expo SDK 58

## Executed Verification Commands & Observed Results

| Suite | Command | Result | Details |
| --- | --- | --- | --- |
| **DB Migrations & Seed** | `npx supabase db reset` | **PASSED (0)** | 13 migrations + A1–C2 English curriculum & IELTS/TOEFL seed |
| **TypeScript Typecheck** | `npm run typecheck` | **PASSED (0)** | `packages/shared` and `apps/mobile` (`0` errors) |
| **ESLint** | `npm run lint` | **PASSED (0)** | `0` errors, `1` warning (`require()` in Jest mock) |
| **Shared Unit Tests** | `npm run test:shared` | **PASSED (0)** | **9/9 tests passed** (`schemas.test.ts` + `v1_1_engines.test.ts`: adaptive mastery, FSRS active-recall gate, deterministic grading, progress intelligence) |
| **Mobile UI Tests** | `npm run test:mobile` | **PASSED (0)** | **2/2 tests passed** (`WelcomeScreen` & `LoginScreen`) |
| **DB & RLS Integration** | `npm run test:db` | **PASSED (0)** | Live Auth, RLS isolation, quota lock, `record_lesson_completion` RPC |
| **V1 Edge Functions E2E** | `npm run test:functions` | **PASSED (0)** | Live 401 check + all V1 endpoints (verified deterministic grading saves AI quota) |
| **Adversarial Security E2E** | `node scripts/test-adversarial-e2e.mjs` | **PASSED (0)** | Cross-user 403, `429 QUOTA_EXCEEDED`, `placement_questions_public`, prompt injection |
| **V1.1 10-Journey E2E** | `node scripts/test-v1-1-journeys.mjs` | **PASSED (0)** | All 10 required journeys verified end-to-end in `AI_PROVIDER=mock` mode + `exercises_public` key hiding |
| **Android Metro Bundle** | `npx expo export --platform android` | **PASSED (0)** | 1,353 modules compiled to 4.2 MB Hermes `.hbc` |

## External / Unverified Scope
- Live external LLM (`openai`, `anthropic`, `gemini`) and `openai_whisper` STT calls were not executed due to absence of external API keys in this environment.
- Physical Android/iOS device runtime QA was not executed in this headless environment.
