# LangLearn — Directive 202 Customer Experience Report

Date: 2026-12-21  
Scope: local browser and synthetic learner fixture. No production deployment, paid provider, subscription purchase or external communication.

## Executive result

LangLearn is understandable and usable as a first-time English learner in the local connected demo. The full synthetic learner journey completed: registration → target language → learning goal → placement assessment → personalized plan → lesson exercise → writing feedback → speaking mock-STT analysis → AI Tutor. Two independently fixable accessibility defects were fixed in shared/auth/onboarding UI and re-verified in the browser.

## Route discovery and roles

19 learner-facing source route entries were discovered under `apps/mobile/app`. Fresh browser coverage included welcome, registration, login, forgot password, language selection, learning goals, placement, home, learn, lesson, vocabulary SRS, writing, speaking, AI Tutor, progress, profile and premium surfaces. Role tested: first-time learner plus authenticated synthetic learner. Admin/teacher roles were not discovered in this product scope.

## Customer journey evidence

- Welcome clearly explained placement, personalized plans and AI tutor; Create Account and Sign In were visible.
- Synthetic registration succeeded with a local-only account and entered onboarding.
- Language selection exposed English full-track availability and alternatives.
- Learning goals exposed seven goal choices, daily commitment options and CEFR self-estimate.
- Placement accepted five answers, returned verified C2 / 96%, skill breakdown and focus area, then built an English C2 daily conversation plan.
- Home showed streak, XP, daily goal, active plan, next lesson and practice studios.
- Lesson exercise 1 and 2 accepted correct answers, disabled completed choices and returned deterministic 100% feedback with severity and explanation.
- Writing Studio returned estimated B2, 72%, per-skill scores, corrected version and follow-up task.
- Speaking Practice returned explicit `STT: mock`, confidence, transcript, scores and provider limitation copy.
- AI Tutor returned a level-aware explanation and next prompt.
- Profile exposed quota, interface language, premium boundary and sign-out.
- Premium correctly stated checkout is unavailable in local mode; no payment was attempted.

## Defects fixed

1. Shared `Input` accessibility label could be overwritten by prop spreading. Fixed in `apps/mobile/src/components/ui.tsx`; the label is now applied after spread.
2. Login “Forgot password?” was only generic text in the accessibility tree. Added `accessibilityRole="link"` and an explicit label; browser re-test exposed `link "Forgot password?"` and navigation to `/forgot-password`.
3. Onboarding goal cards, daily study choices, CEFR choices and placement multiple-choice answers were generic controls. Added button roles, meaningful labels and selected states; browser re-test exposed named controls and completed the placement journey.

## Mobile and visual evidence

- CDP browser emulation at 360px, 390px and 768px showed `innerWidth === scrollWidth` on the home route; no horizontal overflow.
- A filled 390px dashboard screenshot was captured. It showed the learner greeting, CEFR track, progress card, primary Continue Learning action, practice studios and bottom navigation without clipping.
- Physical iOS/Android device behavior is not claimed.

## Classification

| Requirement | Status | Evidence / limitation |
|---|---|---|
| First-time learner understands product | VERIFIED | Welcome and onboarding copy inspected. |
| Registration/authentication | VERIFIED locally | Synthetic account registered and authenticated. |
| Onboarding and placement | VERIFIED locally | Language, goal, 5-question placement and plan generation completed. |
| Core lesson workflow | VERIFIED locally | Two exercises graded with visible feedback. |
| Writing intelligence | VERIFIED locally | Structured score/correction/follow-up returned. |
| Speaking/STT | PARTIAL | Mock STT explicitly verified; real provider and microphone hardware unverified. |
| AI Tutor | VERIFIED locally / provider-partial | Level-aware local connected response verified; real-model comparison remains open. |
| Progress and Learning DNA | VERIFIED locally / persistence-partial | Progress and calculator rendered; full independent persisted journey remains bounded by prior evidence. |
| Subscription/checkout | EXTERNAL GATE | Premium boundary is visible; checkout intentionally unavailable locally. |
| Responsive browser | VERIFIED for tested home widths | Physical devices and all routes remain unverified. |
| Formal accessibility conformance | PARTIAL | Targeted roles/labels fixed; no formal WCAG audit claimed. |
| Educational efficacy / willingness to pay | UNVERIFIED | Requires real learners and commercial testing. |

## Fresh regression

- `npm run typecheck`: PASS (shared and mobile).
- `npm run lint`: PASS (Expo lint).
- `npm run test:shared`: 4 suites, 16 passed, 0 failed.
- `npm run test:mobile`: 1 suite, 2 passed, 0 failed.
- Fresh local test total: 18 passed, 0 failed.
- Existing Directive 183 evidence remains separate: 18 passed, 0 failed plus previously recorded web/Android export evidence; it is not relabeled as this fresh run.

## Remaining gates

- Supabase/Auth/RLS disposable production-like verification and persisted authenticated journey.
- Real provider comparison for AI/STT/TTS, quota/subscription E2E and payment provider setup.
- Physical device acceptance, formal accessibility, age/content/retention review.
- Deployment, backup/restore, monitoring, DR and store release authorization.
- Real learner usability, retention and willingness-to-pay evidence.

## Acceptance request

Accept the bounded local learner-experience scope and the three accessibility improvements. Keep LangLearn **PARTIAL for production/commercial acceptance** until the external and unverified gates are evidenced.
