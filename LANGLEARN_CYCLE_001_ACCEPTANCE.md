# LangLearn Cycle 001 — Directive 059 Final Acceptance Report

Date: 2026-12-19  
Scope: local repository, local Supabase and installed local Ollama only. No production deployment, paid API traffic, live payments, customer data, or Greenora AI changes.

## Closure classification

| Requirement | Status | Verified evidence / limitation |
|---|---|---|
| 1. Actual AI tutor integration | VERIFIED (local) | Authenticated Edge Function requests reached Ollama `qwen3:1.7b`, returned schema-valid tutor JSON, persisted conversation/message, and account usage returned 200. Two runs measured 4,253 ms and 4,467 ms; Ollama reported 100% GPU. |
| 2. Real speech pipeline | PARTIAL / EXTERNAL GATE | `whisper.exe` and `ffmpeg.exe` are installed, but no compatible local Whisper model artifact was present and downloads/paid APIs were not authorized. Mobile TTS uses Expo Speech; connected STT/TTS audio round-trip and latency are unverified. |
| 3. Curriculum completeness | VERIFIED (local target) | Validator/sync reports 19 units, 20 lessons and 83 exercises; 13 scenarios; no validation errors. This is an original beginner journey, not a comprehensive A1–C2 claim; independent linguistic review remains open. |
| 4. Subscription lifecycle | VERIFIED (synthetic local) | Atomic event RPC and control test cover activation, renewal, expiration, cancellation, payment failure, duplicate handling, invalid signature, unknown mapping and out-of-order rejection. No real billing provider. |
| 5. Privacy/account controls | VERIFIED (local) / EXTERNAL GATE | Authenticated export, explicit confirmation, recent JWT authentication, global session revocation, stale-token rejection and synthetic deletion execution passed locally. Retention policy and production deletion worker remain external gates. |
| 6. Security and tenant isolation | VERIFIED (local) | DB/RLS integration, adversarial journey and authorization checks passed; rate limiting is atomic and fail-closed. |
| 7. Backup and restore | PARTIAL | Existing 116,403-byte backup restored into a separate disposable database with 43 public tables and 235 public constraints. Synthetic profile/path/lesson/progress/tutor/subscription/quota relationships passed in a rolled-back smoke transaction. Backup contains schema/functions, not actual user data; production restore remains an external gate. |
| 8. Dependency audit | PARTIAL | `npm audit --audit-level=high`: 0 high, 24 moderate dev/toolchain advisories remain. Force remediation was not applied because it requires breaking Jest/Expo changes. |
| 9. Mobile acceptance | PARTIAL | Expo web was started after adding the missing `react-native-web@^0.21.4`; live landing→`/register` navigation, AX tree and screenshot were verified. Synthetic form submission remained disabled; no authenticated learner/device acceptance is claimed. |
| 10. Commercial/production readiness | EXTERNAL GATE | Local runbooks and report paths exist. Store release, legal/privacy policy, support pilot, monitoring, secrets, payment provider and production deployment require operator decisions. |

## Exact verification results

- `npm test`: 14 passed, 0 failed, 0 skipped.
- `npm run typecheck`: PASS.
- `npm run lint`: PASS, 0 errors and 0 warnings.
- `npm run release:local`: curriculum sync passed with 19 units / 20 lessons / 83 exercises; connected scenario passed separately after mock runner normalization.
- `npm run curriculum:verify`: PASS.
- `npm run test:functions`: PASS in mock mode.
- `npm run test:db`: PASS.
- `npm run test:controls`: PASS.
- `node scripts/test-adversarial-e2e.mjs`: PASS.
- Real Ollama Edge E2E: 2/2 passed; 0 failures, 0 skips; 4,253 ms and 4,467 ms.
- `npm audit --audit-level=high`: high 0; 24 moderate residual advisories.

## Directive 059 targeted evidence

- Privacy control test now passes recent JWT authentication, explicit confirmation, global session revocation and stale-token rejection before synthetic deletion.
- Disposable restore application smoke passes with 43 public tables and 235 public constraints; the inserted representative records are synthetic and rolled back. The backup has no actual user data rows, so data restore is PARTIAL rather than VERIFIED.
- Live Expo command: `npm --workspace=apps/mobile run web -- --port 8081`. It initially reported the exact missing `react-native-web@^0.21.4` dependency; the dependency was added and the app then rendered `LangLearn` at `http://127.0.0.1:8081/`, with navigation to `/register` and a genuine browser screenshot. The synthetic form submission did not complete, so authenticated learner acceptance remains PARTIAL.
- Android export: `npx expo export --platform android` passed and generated `apps/mobile/dist/_expo/static/js/android/entry-c4795e0dc5e8269f7e57d258dc67adc2.hbc` (4.8 MB). Device installation was not performed.
- Final regression after the targeted changes: `npm test` 14 passed / 0 failed / 0 skipped; `npm run typecheck` PASS; `npm run lint` PASS; `npm run test:db` PASS; `npm run test:functions` PASS; `npm run test:controls` PASS.

## Evidence paths

- This report: `LANGLEARN_CYCLE_001_ACCEPTANCE.md`
- Historical gap review: `LANGLEARN_CYCLE_001_GAP_REVIEW.md`
- Operational migration: `supabase/migrations/20261219000100_cycle001_operational_controls.sql`
- Release workflow: `scripts/release-local.mjs`
- Restore workflow: `scripts/restore-disposable-local.ps1`
- Control tests: `scripts/test-cycle001-controls.mjs`
- Real-provider test: `scripts/test-real-ollama-e2e.mjs`
- Curriculum source: `packages/shared/src/curriculum-v1-2.ts`

## Remaining limitations / external gates

Connected local STT/TTS audio acceptance, a compatible local speech model, recent-auth/session-revocation/retention policy, independent educational review, physical mobile acceptance, dependency remediation, payment/store/legal approval, production observability and production deployment remain open. No claims are made for phoneme-level scoring or paid-provider availability. Greenora AI remains untouched and optional.
