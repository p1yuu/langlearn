# LangLearn Cycle 002 — Directive 106 Interim Engineering Report

Date: 2026-12-20. Scope is disposable local engineering only.

## Current verification

- Curriculum sync and validation: **VERIFIED locally** — 19 units, 20 lessons, 83 exercises, 13 scenarios, 0 validation errors.
- Shared/mobile regression: **VERIFIED** — 14 passed, 0 failed, 0 skipped.
- DB/RLS integration: **VERIFIED locally**.
- Edge Functions and AI engine in mock mode: **VERIFIED locally**.
- Cycle 001 controls: **VERIFIED locally**.
- Adversarial security/E2E journey: **VERIFIED locally**.
- Typecheck and lint: **VERIFIED**.
- Web registration surface: **PARTIAL** — registration form reached and filled in the connected browser; submit did not navigate in this run.
- Real AI: **PARTIAL** — local Ollama models exist, but the running Edge Function service returned provider `mock` for the real-provider assertion. No real-provider result is fabricated for this cycle.
- Speech: **PARTIAL/UNVERIFIED** — Expo TTS exists; no compatible Whisper model artifact and no connected STT/TTS round trip were verified.
- Dependency audit: **PARTIAL** — 24 moderate dev/toolchain advisories remain; forced remediation would downgrade/break the current Jest/Expo toolchain and was not applied.
- Restore: **PARTIAL** — final local backup restored into disposable `langlearn_restore_cycle002`; 43 public tables and 235 public constraints; synthetic application smoke passed in a rolled-back transaction. This is not a populated user-data restore claim.

## Current local performance snapshot

Thirty sequential samples per operation against local Supabase, synthetic learner, current function configuration:

| Operation | p50 ms | p95 ms | Errors |
|---|---:|---:|---:|
| Lesson retrieval | 3.007 | 12.555 | 0 |
| Deterministic exercise submission | 34.406 | 61.706 | 0 |
| AI tutor (mock) | 31.491 | 43.199 | 10 |
| Account usage | 11.775 | 19.229 | 0 |

The 10 AI-tutor errors are consistent with the configured per-minute quota during the 30-call sample and are evidence of enforcement, not a production availability claim. Full raw output is reproducible with `node scripts/measure-cycle002-performance.mjs`.

## Exact commands and results

`npm test`: 14 passed, 0 failed, 0 skipped. `npm run typecheck`: passed. `npm run lint`: passed. `npm run test:db`: passed. `npm run test:functions`: passed in mock mode. `npm run test:controls`: passed. `node scripts/test-adversarial-e2e.mjs`: passed. `npm run curriculum:sync` and `npm run curriculum:verify`: passed after local sync. `npm audit --audit-level=high`: 24 moderate advisories, no high/critical result reported.

`npm run release:local`: passed (database reset, curriculum sync, validation and V1.2 scenario suite). `npx expo export --platform android`: passed; Android bundle emitted to `apps/mobile/dist`.

Concurrent quota control: 25 simultaneous synthetic RPC requests produced 20 allowed and 5 denied, matching the configured atomic per-minute limit.

## Genuine remaining gates

Authenticated browser completion, real-provider current-run evidence, connected speech, end-to-end performance, populated restore, education review, physical device/store acceptance, hosted Supabase, real billing, legal/privacy approval and production observability remain open. No production deployment, paid API, live billing or external communication was used.
