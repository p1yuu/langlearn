# LangLearn Directive 203 — Educational Integrity & Final CX Closure

Date: 2026-12-21  
Scope: local customer experience, educational integrity and persisted-learning verification. No production deployment, billing, paid provider or external communication was used.

## Executive result

The misleading `Verified C2 / 96%` label was traced, removed from the live placement flow, and neutralized for historical rows by migration. The result is now explicitly a preliminary estimate with raw score and self-reported level visible. The local learner journeys for placement, mistake intelligence, vocabulary review and editable study-plan persistence were re-run successfully.

## Educational integrity fix

Root cause was the mock/provider contract mapping a raw score of 90+ to C2, copying `estimatedLevel` into `verifiedLevel`, persisting it as `verified_level_code`, and displaying it as “AI-verified”.

Implemented:

- provider result now returns `verifiedLevel: null` for the short assessment;
- persisted placement/profile rows clear `verified_level_code` while retaining raw score and estimated/current level;
- learner UI says `Preliminary level estimate`, shows self-estimated level and raw score, and states that the result is not formal CEFR certification;
- historical progress rows are displayed as preliminary estimates, never as verified levels;
- migration: `supabase/migrations/20261221000200_educational_integrity_preliminary_levels.sql`;
- targeted schema regression asserts nullable verified level and preliminary summary language.

Browser evidence: a fresh synthetic placement run rendered `Preliminary level estimate: C2`, `Self-estimated: A1`, `Raw assessment score: 96%`, plus the non-certification disclaimer. Progress reload rendered both assessment rows as `Preliminary estimate: C2`, with no “Verified” label.

## Customer journeys verified

| Journey / requirement | Status | Evidence |
|---|---|---|
| Registration and onboarding | VERIFIED locally | Synthetic learner completed registration, language, goal and placement entry |
| Short placement integrity | VERIFIED locally | Preliminary estimate, raw score, disclaimer; no verified claim |
| Representative lesson/exercises | PARTIAL | Beginner/intermediate local lesson and grammar exercise used; comprehensive curriculum review remains open |
| Mistake Intelligence | VERIFIED locally | Wrong `are` answer → `Needs Review`, major severity, corrected `is`, explanation/action; Progress showed persisted grammar mistake `1x` |
| Memory Guardian / SRS | VERIFIED locally | Vocabulary `NEW` → Show Answer → Good → `LEARNING`, next review in 2d; review state visible after flow |
| Personal Learning DNA | PARTIAL / honest | Unknown skills and “More evidence needed” shown where sample is insufficient; broad history is not claimed |
| Editable Goal-to-Fluency roadmap | VERIFIED locally | Save action became `Plan saved`; planning arithmetic is explicit and does not claim fluency prediction |
| Writing feedback | VERIFIED locally | Structured local writing result inspected; educational efficacy not claimed |
| Speaking feedback | PARTIAL | Local mock STT and scores inspected; real microphone/provider round trip remains open |
| AI Tutor / Conversation Lab | PARTIAL | Local deterministic tutor flow inspected; paid/real provider behavior remains unverified |
| Supabase/Auth/RLS persistence | PARTIAL | Local application persistence exercised; hosted Auth/RLS and restore/restart proof remain external gates |

## Verification

- Shared tests: 4 suites, 16 tests passed, 0 failed, 0 skipped.
- Mobile tests: 1 suite, 2 tests passed, 0 failed, 0 skipped.
- Fresh total: 18 passed, 0 failed, 0 skipped.
- Typecheck: PASS.
- Expo lint: PASS.
- Browser/mobile emulation from Directive 202: 360, 390 and 768px home layouts had no horizontal overflow.

## Remaining limitations and external gates

Content quality is not comprehensively human-reviewed. CEFR certification, learning efficacy, pronunciation accuracy and fluency prediction are not claimed. Real LLM/STT/TTS comparison, physical iOS/Android microphone testing, hosted Supabase/Auth/RLS, production backup/restore, billing/subscription, legal/privacy review, observability, deployment and store release remain external or unverified. The app is ready for bounded local acceptance, not production acceptance.

## Customer experience acceptance request

Request CEO acceptance of Directive 203 within the verified local boundary and authorization to freeze LangLearn, while preserving the listed external gates as open.
