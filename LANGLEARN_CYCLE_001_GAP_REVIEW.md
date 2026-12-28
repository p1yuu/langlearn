# LangLearn — Continuous Improvement Cycle 001 Gap Review

Date: 2026-12-19  
Directive: 056 / Directive 043  
Scope: repository and disposable local Supabase stack only. No production deployment, payment, external provider, or real learner data was used.

## Executive classification

LangLearn is technically coherent for a local/mock-backed MVP, but it is not yet externally production-verified. No P0 defect was found in the inspected local scope. The highest closure items are real-provider verification, production-grade distributed rate limiting, reproducible content synchronization, and a documented restore procedure that works on the target operator environment.

## Verified current evidence

| Requirement | Classification | Evidence |
|---|---|---|
| Learning engines, CEFR, adaptive/SRS, deterministic grading | VERIFIED (local) | `npm test`: shared 12/12; current V1.2 E2E passed after local curriculum sync; `packages/shared/src/*` |
| AI tutor, structured schemas, prompt-injection/adversarial paths | VERIFIED (mock/local); PARTIAL (real provider) | `npm run test:functions` passed; adversarial E2E passed; provider adapter in `supabase/functions/_shared/ai-provider.ts` |
| Customer/learner content ingestion and curriculum validation | PARTIAL | Validator reports 10 units, 11 lessons, 17 exercises, CEFR A1–C2 and 13 scenarios; DB report was absent until `npx tsx scripts/sync-v1-2-curriculum.mjs` was run |
| STT/TTS and pronunciation | PARTIAL | Mock STT path and mobile TTS path exist; OpenAI Whisper path is implemented but no external-key run; phoneme-level scoring is explicitly unsupported |
| Mobile auth/onboarding/navigation/exercises/progress | VERIFIED (tests/local); UNVERIFIED (physical devices/offline/accessibility) | mobile 2/2; typecheck passed; no device matrix or offline evidence in this cycle |
| Subscription/quota data model and quota enforcement | VERIFIED (local) | DB/RLS and Edge E2E passed; subscription is read-only to client and quota is server-controlled |
| Payment lifecycle/webhooks/renewal/cancellation | UNVERIFIED / EXTERNAL GATE | No payment provider/webhook implementation was found in the inspected tree; no real payment was attempted |
| Tenant/user isolation and auth/RLS | VERIFIED (local) | `npm run test:db` passed and adversarial E2E passed, including cross-user access checks |
| Backup generation | VERIFIED (local) | `scripts/backup-local-db.ps1` produced a 104,777-byte SQL dump |
| Backup restoration | PARTIAL | Restore script is safely local-only but cannot run because host `psql` is unavailable; direct dump replay into the already-initialized stack conflicts, and a fresh standalone DB requires Supabase platform schemas. A successful operator-grade restore is not claimed |
| Dependency audit | PARTIAL | `npm audit --audit-level=high` reported 25 vulnerabilities: 1 high (zod), 24 moderate (glob/minimatch/Jest chain). Automatic `--force` remediation was not applied |
| Commercial/store readiness | EXTERNAL GATE | No production deployment, store/device approval, privacy/support operations, pricing/payment decision, or real-provider cost validation was performed |

## Current test counts

- Shared: 3 suites, 12 tests passed, 0 failed, 0 skipped.
- Mobile: 1 suite, 2 tests passed, 0 failed, 0 skipped; React `act(...)` warning emitted.
- Combined `npm test`: 14 passed, 0 failed, 0 skipped.
- Database/RLS integration: passed; synthetic User A/User B isolation, bootstrap, quota immutability, and completion RPC scenarios passed.
- Edge Function E2E: passed in mock AI mode; unauthenticated rejection, placement, curriculum, lesson, deterministic grading, tutor persistence, and quota scenarios passed.
- Adversarial security/E2E: passed.
- V1.2 curriculum/mastery/AI-readiness E2E: initially failed because the validation report row was absent; passed after the existing local sync script was run.
- Lint: 0 errors, 1 warning in `apps/mobile/src/__tests__/ui-and-navigation.test.tsx` (`require()` style import).
- No current real OpenAI/Anthropic/Gemini/Whisper result, latency benchmark, resource benchmark, physical-device result, or production restore result is claimed.

## Prioritized gaps and proposed order

### P1

1. Make content synchronization a first-class, reproducible release step. Add an npm script/CI check for `scripts/sync-v1-2-curriculum.mjs`, ensure the validation report is present after a fresh reset, and fail readiness if published content is absent. Affected: `package.json`, `scripts/sync-v1-2-curriculum.mjs`, seed/deployment documentation.
2. Add and verify a target-environment restore runbook. Either package/use the Supabase-compatible `psql` path or explicitly use the local DB container, then test backup → clean disposable restore → row/RLS smoke checks. Affected: `scripts/restore-local-db.ps1`, `LANGLEARN_DEPLOYMENT_GUIDE.md`.
3. Execute a controlled real-provider matrix when credentials and approval exist: one text provider, Whisper STT, TTS, timeout/malformed-response/provider-error cases, measured latency and resource usage. Until then keep mock mode clearly labeled.
4. Replace or backstop the in-memory per-isolate minute limiter with a globally enforced distributed limit before production. Current daily DB quota is present, but the minute limiter is not a cross-isolate guarantee. Affected: `supabase/functions/_shared/auth.ts` and quota migrations.

### P2

1. Add physical Android/iOS smoke coverage, audio permission/failure coverage, accessibility checks, responsive-layout evidence, and an explicit offline behavior decision.
2. Resolve the single lint warning and the mobile React `act(...)` test warning.
3. Add account deletion/export workflow and document retention/redaction behavior; current schema cascades are not equivalent to a user-facing privacy workflow.
4. Define and test the subscription provider lifecycle (activation, renewal, expiration, cancellation, duplicate/out-of-order events) before enabling premium commercialization.
5. Add performance/resource benchmark scripts for representative lesson, tutor, STT, and TTS flows.

### P3

1. Expand content breadth and independent pedagogical review beyond the current validated catalog; do not infer educational effectiveness from automated tests.
2. Add release screenshots, support runbooks, store metadata, privacy policy, beta acceptance criteria, and cost model after product/commercial decisions are made.

## Acceptance boundary

The local implementation and security behavior are substantially verified. Final production acceptance remains blocked by the P1 real-provider, distributed-rate-limit, reproducible-content-release, and operator-grade-restore gates, plus external device/store/payment/privacy decisions. No fabricated readiness or educational-effectiveness claim is made.
