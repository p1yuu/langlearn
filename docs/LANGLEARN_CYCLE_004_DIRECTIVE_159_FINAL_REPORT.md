# LangLearn — Directive 159 Final Revenue Readiness Report

Date: 2026-12-20  |  Scope: LangLearn only

## Executive status

**PARTIAL — text-first local product foundation and subscriber-preparation are
ready; production launch, billing, stores, real-provider AI and complete
browser learner lifecycle remain open.** The initial offer is a useful text
learning product for Turkish-speaking English learners, subject to the limits
below. No CEFR certification or educational-effectiveness claim is made.

## Capability classification

| Capability | Status | Evidence / limitation |
|---|---|---|
| Registration/authentication | PARTIAL | UI and Supabase Auth/RLS implementation exist; fresh browser synthetic registration submission remained pending and did not navigate. |
| Placement assessment | VERIFIED locally | Placement schema, questions and Edge Function journeys pass in mock mode. |
| Personalized learning path | VERIFIED locally | Curriculum generation and V1.2 curriculum scenario suite pass. |
| Structured lessons/exercises | VERIFIED locally | Shared curriculum/engine tests and adversarial journeys pass. |
| Vocabulary/SRS/progress | VERIFIED locally | Atomic RPC, SRS and progress tests pass. |
| AI conversation tutor/grammar correction | PARTIAL | Mock Edge Function E2E and persisted history pass; real Ollama run was not active in this environment. |
| Speaking/TTS | PARTIAL | Expo Speech implementation exists; compatible local Whisper artifact and connected round-trip are not evidenced. |
| Premium entitlements/quota | VERIFIED locally | Subscription/usage controls, quota RPC and concurrent quota test pass; premium UI is informational, not checkout. |
| Text-first launch before voice | PARTIAL | Technically feasible locally; hosted Auth, real AI provider, browser lifecycle, legal and billing gates remain. |

## Provisional segment

Recommended first segment: Turkish-speaking independent English learners and
working professionals, using the existing Turkish interface and English
curriculum. This is based on current localization/content evidence only; no
demand, conversion or retention claim is made. Arabic-speaking English learners,
English-speaking Turkish learners and students remain later hypotheses.

## Connected learner demonstration

Synthetic browser registration form was filled with a synthetic account. The
submit control entered a disabled/pending state, but no navigation to authenticated
onboarding occurred. Therefore the complete registration → placement → path →
lesson → exercise → vocabulary → tutor → progress → premium flow is **PARTIAL**.
API/database evidence must not be substituted for browser evidence. Existing
local reports remain historical and are clearly separated.

## Fresh verification

- `npm test`: **14 tests passed, 0 failed** (12 shared, 2 mobile).
- `npm run typecheck`: passed for shared and mobile.
- `npm run lint`: passed.
- `npm run test:db`: passed — PostgreSQL/Auth/RLS/RPC.
- `npm run test:functions`: passed — Edge Function E2E in explicit mock mode.
- `npm run test:controls`: passed.
- `npm run test:activation`: passed.
- `node scripts/test-adversarial-e2e.mjs`: passed.
- `npm run curriculum:verify`: passed.
- `npm run test:quota-concurrency`: passed — 25 concurrent requests, 20 allowed,
  5 denied.
- `npm run economics:test`: **15/15 scenarios valid**.
- `npm run export:android`: passed; Android bundle generated in `apps/mobile/dist`.
- `npm run test:real-ollama-cycle002`: failed as expected for current environment:
  provider was `mock`, not `ollama`. This is **UNVERIFIED**, not real-model
  evidence and not silently counted as a pass.

## Economics and commercial preparation

The executable calculator covers 15 scenarios (5 active-user scales × 3 usage
profiles), with MRR/ARR, free/paying users, AI, infrastructure, payment/store,
fixed costs, contribution, operating profit, cost per user, CAC payback and
target-profit reach. The output is illustrative: provider tariffs, taxes, store
policies, conversion, retention and acquisition are unknown. It is not a
forecast or price commitment.

Existing commercial artifacts reused: onboarding acceptance, learner demo,
pricing inventory, unit economics, AI commercial acceptance, deployment
architecture, content review, marketing kit and founder activation checklist.

## Revenue blockers and external gates

1. Hosted Supabase project, production secrets and Auth confirmation flow.
2. Real provider contract/key or customer-hosted inference decision.
3. Compatible STT model and real-device audio round-trip.
4. Premium pricing/fiscal/legal/KVKK-GDPR approval and live billing.
5. Expo EAS, Apple/Google developer accounts, signing, store review and
   physical-device QA.
6. Educational/human review, privacy policy, support/SLA and observability.
7. Longitudinal retention evidence; no retention claim is made.

## Changes made

Archived Greenora AI acceptance in `docs/GREENORA_AI_CYCLE_004_CEO_ACCEPTANCE.md`,
updated state/decisions/unfinished and portfolio ledger, and added the root
`npm run export:android` release command so Android export runs from the
workspace root without the prior `App` resolution failure. No paid service,
real customer data, production deployment, model download or billing activation
was used.

## Final completion request

Accept Directive 159 within the bounded local text-first subscriber-preparation
scope, preserve all PARTIAL/UNVERIFIED/EXTERNAL GATE classifications, and keep
production and billing closed until the listed gates have evidence.
