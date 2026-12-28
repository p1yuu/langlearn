# LangLearn V1 — Production Readiness Assessment

**Assessment Date:** 2026-12-18  
**Honest Overall V1 Readiness:** **Locally engineering-complete; external production and human-release gates remain.**

## 1. Readiness by Layer

| Layer | Status | Honest Readiness | Evidence |
| --- | --- | --- | --- |
| **PostgreSQL Schema, RLS & RPCs** | Locally verified | **100% local** | 14 ordered migrations, RLS/RPC tests, and adversarial database checks pass |
| **AI Engine & Edge Functions** | Mock verified | **100% local** | All 9 functions verified in mock mode; live provider credentials remain external |
| **Mobile App (Expo / Android)** | Bundle verified | **100% local** | Typecheck, lint, Jest, and Android Hermes export pass; device/store QA remains external |
| **CI/CD & Operations Documentation** | Prepared | **100% local** | CI, deployment guide, backup/recovery runbook, structured logging, and `.env.example` present |

## 2. Remaining Blockers Before Public Release
1. **External LLM Credentials:** Configure a selected provider key in Supabase Secrets and run smoke tests against the live provider.
2. **Hosted Supabase Project:** Provision production Supabase, run `supabase db push`, deploy the 6 Edge Functions, and enable email confirmations + CAPTCHA.
3. **Physical Device / Emulator QA & Store Signing:** Run `eas build --profile preview` on real Android/iOS devices to verify `expo-speech` TTS, keyboard avoidance, and auth redirects end-to-end.
4. **Backup, monitoring and incident sign-off:** Configure hosted retention/PITR, alert thresholds, and incident ownership using the procedures in `LANGLEARN_DEPLOYMENT_GUIDE.md`.
5. **Exercise Answer Storage Note:** `exercises.correct_answer` is stored for server-side evaluation; for high-stakes assessments, prefer server-only evaluation (already implemented for `placement_questions_public`).

The older `LANG_LEARN_RECOVERY_AUDIT.md` is a historical pre-engineering snapshot from 2026-12-09 and is superseded by the current repository, test reports, and this assessment.
