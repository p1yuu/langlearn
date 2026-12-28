# LangLearn Cycle 002 Decisions

- Directive 159: launch feasibility is text-first; voice is optional until a
  compatible model, real-device and commercial licensing evidence exists.
- Directive 159: recommend a language pair only from existing curriculum and
  localization evidence. Do not claim CEFR certification, educational
  effectiveness or market demand.
- Directive 159: premium UI remains non-checkout until hosted billing, store
  accounts, pricing and legal approval are explicit.

- Use synthetic learner accounts and local Supabase only.
- Preserve the supported language scope and do not claim CEFR certification or unsupported language pairs.
- Keep mock AI as the deterministic default for tests; real Ollama is optional and must be reported separately from mocked results.
- Do not download large models, activate paid APIs, or enable live billing.
- Classify browser submission, real STT/TTS round-trip, production backup/RPO-RTO, dependency remediation and store/device acceptance separately from local verification.
# Directive 107 closure decisions

- Keep the final matrix evidence-led: browser, connected speech, customer acceptance and production infrastructure remain PARTIAL, UNVERIFIED or EXTERNAL GATE where no direct evidence exists.
- Use explicit `.env.ollama.local` for real-provider verification; do not infer real-model behavior from the default mock runtime.
- Do not apply `npm audit fix --force`: current findings are moderate and mainly transitive development/toolchain paths, while the proposed automatic remediation introduces incompatible major changes.
- Treat the populated restore as a disposable local restore. The target auth identity row is present, but live password authentication is not claimed until a separately configured Auth service is tested.

## Directive 135 decisions

- Activation events are first-party, milestone-only, idempotent and tenant/user scoped; no IP, device fingerprint, raw message or external analytics provider is stored.
- Registration email verification remains enabled; local UX may explain confirmation, spam and recovery but must not bypass Auth controls.
- Premium UI is informational only in this cycle. No live checkout, price approval, store submission or paid provider activation is authorized.
- Mock AI remains deterministic regression evidence; local Ollama and any future speech provider must be reported separately.


## Directive 182

- Reuse existing adaptive mastery, SRS, curriculum, correction, AI provider, quota and Auth/RLS systems.
- Keep insufficient evidence unknown and avoid unsupported proficiency, fluency, forgetting or pronunciation claims.

## Directive 183

- Use `exercise_attempts` as the source of truth for mistake records and `vocabulary-review` as the only SRS scheduler.
- Persist plans additively; never overwrite completed lesson or review history.

## Directive 202 decisions

- Evaluate LangLearn as a first-time English learner before expanding features.
- Keep local mock STT and deterministic AI responses explicitly labeled; never present them as real-provider evidence.
- Preserve the local-only premium boundary; no checkout or subscription action is enabled.
- Treat the three targeted accessibility fixes as implementation closure for this cycle, while keeping formal conformance and device testing open.

## Directive 203 decisions

- A short assessment may produce a preliminary estimate and raw performance, never an independently verified CEFR classification.
- Preserve raw score and estimated/current level for learning personalization, but clear verified-level fields until a separately validated assessment exists.
- Mistake Intelligence and Memory Guardian must use their existing persisted attempt/SRS authorities; no synthetic “resolved” or review history is invented.
- Roadmap arithmetic may describe planned study time, but must not promise fluency, speed or educational efficacy.

## Directive 204 decision

- Freeze LangLearn after bounded local CX and educational-integrity acceptance; transfer unresolved gates to commercial activation and do not start another LangLearn cycle without CEO direction.
