# LangLearn Cycle 004 State — Directive 159

- CEO accepted and archived Greenora AI Directive 158; LangLearn is now the
  only active implementation scope. Do not modify Greenora AI.
- Directive 159 mission: first potential paying subscribers. Preserve text-first
  launch, synthetic-data boundaries and all external voice/store/billing gates.

- Status: Cycle 003 implementation in progress within local commercial-preparation scope; no production deployment or live billing.
- CEO activated this cycle after accepting FSOS Cycle 002.
- Local Supabase is running and V1.2 curriculum has been synced: 19 units, 20 lessons, 83 exercises, 13 scenarios.
- Fresh automated baseline: shared/mobile 14/14 tests passed; DB/RLS passed; mock Edge Function E2E passed; curriculum E2E passed after sync; controls passed; adversarial E2E passed; lint/typecheck passed.
- Directive 107 final closure report is in `docs/LANGLEARN_CYCLE_002_DIRECTIVE_107_FINAL_CLOSURE.md`.
- CEO acceptance is recorded in `docs/LANGLEARN_CYCLE_002_CEO_ACCEPTANCE.md`; unresolved browser, speech and restored-auth items transfer to Cycle 003.
- Registration form was reached and filled, but submit did not navigate in the connected browser run; authenticated learner lifecycle remains PARTIAL and no navigation is fabricated.
- Populated disposable restore `langlearn_restore_cycle002_populated_v6` contains matching synthetic application rows and values; target auth identity exists, but live target-password authentication remains unverified.
- Real Ollama was explicitly enabled and verified with `qwen3:1.7b`: cold 4019 ms, warm 6470 ms, concurrent 6822/8674 ms, persisted conversations and HTTP 200 usage.
- STT is PARTIAL: executables exist but no compatible local Whisper model artifact was found. TTS is implemented through Expo Speech; connected audio round-trip remains unverified.
- Activation instrumentation added with privacy-conscious idempotent RPC and local RLS/persistence test; no external analytics provider or retention metrics are claimed.
- Registration confirmation messaging now gives actionable sign-in, spam and recovery guidance; premium screen is explicitly non-checkout local UI.
- Directive 135 package: `docs/LANGLEARN_CYCLE_003_DIRECTIVE_135_FINAL_CLOSURE.md`.
# Directive 182 — LangLearn Adaptive Learning Intelligence

- Active project under CEO-approved bounded scope.
- Added deterministic Learning DNA, Mistake Intelligence, Memory Guardian projection, Roadmap and Learning Value Calculator contracts; connected DNA and study-plan cards to Progress.
- Fresh shared verification: 16 passed; shared and mobile typecheck passed after final correction.
- Supabase/Auth/RLS, browser, Expo export, real-provider and production gates remain open.
- Fresh verification: 18 tests passed (16 shared + 2 mobile), typecheck and lint passed, Expo web export passed from `apps/mobile`; Android and authenticated Supabase/browser flows remain open.

## Directive 183 — Connected learning closure

- Added authoritative mistake metadata migration and answer-evaluation source-attempt linkage.
- Added persisted `user_study_plans` and editable Progress plan save flow; recurring mistakes are visible in Progress.
- Existing SRS review function/screen remains the single scheduling authority.
- Fresh verification: 18 tests passed, typecheck/lint/web export/Android export passed; Supabase/Auth/RLS and browser remain unverified.

## Directive 202 customer experience closure

- Fresh browser learner journey completed with a synthetic local account: registration, language, goal, placement, plan, lesson, writing, speaking mock-STT, AI Tutor, progress/profile and premium boundary.
- Fresh mobile browser home overflow checks: 360/390/768 passed; 390px screenshot captured.
- Three accessibility fixes implemented: shared Input label ordering, forgot-password link semantics, and onboarding/placement option semantics.
- Fresh regression: shared 16/16, mobile 2/2, typecheck and Expo lint PASS.
- Report: `docs/LANGLEARN_DIRECTIVE_202_CX_REPORT.md`; defect register: `docs/LANGLEARN_DIRECTIVE_202_CX_DEFECT_REGISTER.md`.
- Production/auth provider, physical device, formal accessibility, subscription and real-learner gates remain open.

## Directive 203 educational integrity closure

- Removed the misleading short-assessment “Verified C2 / 96%” claim. Placement now stores no verified CEFR level and presents a preliminary estimate with raw score, self-report and explicit non-certification language.
- Historical verified columns are cleared by `20261221000200_educational_integrity_preliminary_levels.sql`; Progress also hardens display to preliminary language.
- Re-ran Mistake Intelligence: incorrect answer, classification, explanation, targeted review action and persisted Progress record verified locally.
- Re-ran Memory Guardian: vocabulary moved from NEW to LEARNING after Good, with next review in 2d.
- Re-ran editable study plan: `Plan saved` persisted in the local learner session; calculator explicitly avoids fluency claims.
- Fresh regression after targeted test: shared 16/16, mobile 2/2, typecheck and lint PASS; 0 failures and 0 skips.
- Report: `docs/LANGLEARN_DIRECTIVE_203_EDUCATIONAL_INTEGRITY_REPORT.md`; defect register: `docs/LANGLEARN_DIRECTIVE_203_DEFECT_REGISTER.md`.

## Directive 204 acceptance

- CEO accepted LangLearn bounded local CX and educational integrity.
- LangLearn is frozen; acceptance archive: `docs/LANGLEARN_CX_CEO_ACCEPTANCE.md`.
- Remaining production, provider, device, export, billing, legal and recovery gates remain open and are not treated as verified.
