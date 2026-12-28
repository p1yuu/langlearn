# LangLearn Cycle 003 — Directive 135 Closure

| Package | Status | Evidence/boundary |
|---|---|---|
| First-session learner experience | PARTIAL | Registration messaging fixed; mock Edge Function and curriculum journeys pass; fresh connected browser completion not yet captured. |
| Content/learning quality | PARTIAL | 19/20/83/13 catalog validation passes; human linguistic review remains. |
| Real AI tutor | VERIFIED locally / PARTIAL for production | Fresh Ollama matrix passed with `qwen3:1.7b`: cold 5,901 ms, warm 4,228 ms, concurrent 7,129/9,013 ms; four replies and account-usage returned successfully. Production provider/SLA remains open. |
| Speech/pronunciation | PARTIAL | Expo TTS and speaking function exist; repo scan found no connected Whisper/STT executable or model, so end-to-end speech remains unverified. |
| Subscription/entitlements | VERIFIED locally | Synthetic states, server quota and controls pass; no live checkout. |
| Unit economics | VERIFIED | 15 scale/usage scenarios and arithmetic checks pass. |
| Activation instrumentation | VERIFIED locally | Idempotent RPC, RLS and persistence test pass; no real retention metrics fabricated. |
| Mobile/store readiness | PARTIAL | Typecheck/lint passed and `npx expo export --platform android` produced `apps/mobile/dist` with a 4.8 MB Android bundle; signing, physical device, store and policy gates remain. |
| Marketing package | VERIFIED as unpublished draft | Consumer materials are scoped to verified capabilities. |
| Deployment | PARTIAL | Local Supabase/RLS/restore evidence reused; production providers, legal and DR remain external. |

Fresh implementation evidence: activation test passed; database/RLS passed; mock Edge Function E2E passed; curriculum E2E passed after curriculum sync; shared 12/12 and mobile 2/2 tests passed; typecheck/lint passed; economics 15/15 passed; real Ollama matrix passed; Android export passed. `npm audit --audit-level=high` reported 24 moderate findings and no high/critical findings; remediation is deferred because the suggested force fix is breaking. No production deployment, purchases, paid APIs, live billing or external acquisition occurred.
