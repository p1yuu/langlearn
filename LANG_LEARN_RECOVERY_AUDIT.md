# LangLearn — Recovery & Pre-MVP Audit Report (Historical)

> Superseded snapshot. This document describes the repository before the LangLearn implementation began on 2026-12-09. It is retained for provenance only; use `LANGLEARN_PRODUCTION_READINESS.md`, `LANGLEARN_DIRECTIVE-011_EXECUTION_REPORT.md`, and the current test commands for present state.

**Audit Date:** 2026-12-09  
**Workspace Audited:** `c:\Users\ahmet\Desktop\langlearn`  
**Audit Scope:** Full repository inspection (read-only). No source code, dependencies, migrations, or records were modified.

---

## 1. Executive Summary

The `langlearn` workspace is **not a software codebase yet**. It is a **pre-engineering asset and product-vision directory** containing no application source code, no backend, no database, no tests, and no version control (`.git` is absent).

Development stopped after producing:
1. A product-vision and sci-fi world-building specification (`what is langlearn.txt`, 1,916 lines) oriented around a 1,000-level sci-fi RPG ("Planet 01 — Aurelia").
2. A Blender 5.2 / MPFB 2 3D character pipeline (`3d/`) with 7 rigged character models, build scripts, high-res PNG renders, and compressed WebP portraits/avatars.
3. Three environment/character concept art images (`concept-art/`).

Under the new product decision—shipping a **simple, production-oriented AI-powered language-learning mobile MVP** without 3D environments, universe maps, Blender assets, or advanced gamification—**0 of the 10 Core MVP features are implemented**. However, the lightweight `.webp` character portraits/avatars in `3d/web/` can be optionally repurposed as AI tutor personas, and the project has a clean slate to build a modern, maintainable mobile + backend architecture without legacy technical debt.

---

## 2. Current Project Completion Percentage

| Area | Completion | Notes |
| --- | --- | --- |
| **Core MVP Software (10 Features)** | **0%** | No mobile app, backend, database, auth, or AI integration exists. |
| **UI / UX Implementation** | **0%** | No screens, navigation, or design-system code in the repo. |
| **Testing & CI/CD** | **0%** | No test suite, linter, typecheck, or Git repository. |
| **Non-MVP 3D & Concept Assets** | **~100% (for 7 chars)** | 7 Blender models, `.glb` exports, `.png` renders, and `.webp` derivatives exist, but are out of scope for the MVP. |
| **Overall MVP Readiness** | **0%** | Effectively a greenfield software build. |

---

## 3. Architecture Overview

### Current State
- **Version Control:** None (no `.git` directory).
- **Frontend / Mobile:** None. (`what is langlearn.txt` mentions React Native + Expo + TypeScript as a preferred direction, but no project was initialized.)
- **Backend / API:** None.
- **Database:** None.
- **Asset Pipeline (Out of MVP Scope):** Blender 5.2 + MakeHuman (MPFB 2) Python scripts (`3d/scripts/*.py`) generating `langlearn_characters.blend`, `.glb` exports (`3d/glb/`), PNG renders (`3d/renders/`), and WebP images (`3d/web/`).

### Repository Inventory

| Path | Contents | Size / Count | MVP Relevance |
| --- | --- | --- | --- |
| `what is langlearn.txt` | Product & sci-fi universe spec (Turkish/English) | 1 file (18.9 KB, 1,916 lines) | Historical reference only; conflicts with simplified MVP scope |
| `3d/langlearn_characters.blend` (+ `.blend1`) | Master Blender 5.2 scene for 7 characters | 2 files (~47.5 MB) | Out of scope (archive/exclude from app repo) |
| `3d/glb/` | 7 character `.glb` exports (`lyra`, `kael`, `orin`, `sera`, `nero`, `varen`, `archivist`) | 7 files (~96.7 MB) | Out of scope (requires 3D engine & texture baking) |
| `3d/scripts/` | Blender Python build scripts (`ll_lib.py`, `common.py`, 7 character scripts) + `__pycache__/` | 9 `.py` + 9 `.pyc` files | Out of scope |
| `3d/renders/` | Full-res PNGs (`avatar_*`, `cutout_*`, `full_*`, `portrait_*`, `lineup_cast*`) + 16 `_checks/` | 30 PNGs + 16 check files (~29.8 MB) | Out of scope for runtime; source for WebP |
| `3d/web/` | Compressed WebP character images (`20–69 KB` each) + 59 legacy files in `3d/web/old/` | 30 active WebP + 59 legacy WebP (~2.7 MB total) | **Reusable** (optional lightweight AI tutor avatars) |
| `3d/README.md` | Documentation of the 3D character pipeline | 1 file (1 KB) | Reference only |
| `concept-art/` | 3 concept `.jpg`s + 3 duplicate/temp `.jpg`s in `_to_delete/` | 6 files (~0.8 MB) | Out of scope |

---

## 4. Implemented Features (vs. Core MVP)

| # | Core MVP Feature | Status | Details |
| --- | --- | --- | --- |
| 1 | Authentication | **Not Implemented (0%)** | No auth provider, user model, or login/signup UI. |
| 2 | AI onboarding | **Not Implemented (0%)** | No onboarding flow or goal/language collection. |
| 3 | Language proficiency assessment (A1–C2) | **Not Implemented (0%)** | No placement test, scoring rubric, or CEFR mapping. |
| 4 | Personalized learning profile | **Not Implemented (0%)** | No user profile, target language, or preference storage. |
| 5 | AI-generated lessons | **Not Implemented (0%)** | No lesson generator, prompt templates, or structured schema. |
| 6 | Interactive exercises | **Not Implemented (0%)** | No exercise UI (multiple choice, fill-in-blank, reorder, etc.). |
| 7 | Grammar and vocabulary learning | **Not Implemented (0%)** | No curriculum, flashcards, SRS, or grammar explanations. |
| 8 | AI-powered answer correction | **Not Implemented (0%)** | No evaluation endpoint or structured feedback UI. |
| 9 | Learning progress tracking | **Not Implemented (0%)** | No XP, streak, mastery, or completion persistence. |
| 10 | AI conversation practice | **Not Implemented (0%)** | No chat/voice interface, session memory, or tutor persona API. |

---

## 5. Missing Features & Gaps

Everything required for a runnable mobile application and backend is missing:
- **Mobile Application:** Expo / React Native (or equivalent) project scaffold, navigation, state management, offline/loading/error states, and all MVP screens.
- **Backend API:** REST or RPC API server to handle auth, user state, lesson/exercise persistence, progress updates, and secure AI orchestration.
- **Database & Migrations:** Relational schema, migrations, and seed/reference data for CEFR levels (A1–C2) and supported languages.
- **AI Orchestration Layer:** Structured JSON output schemas, prompt management, model routing, latency/cost controls, and fallback/retry handling.
- **Observability & Analytics:** Error tracking, API logging, and learning funnel/retention telemetry.

---

## 6. Critical Bugs & Hygiene Issues

Because no application code exists, there are no runtime software bugs to report. However, several **repository and project-level issues** block immediate engineering work:
1. **No Version Control:** The workspace has no `.git` repository. Initializing Git (with `.gitignore` and Git LFS or external asset storage) is mandatory before writing code.
2. **Large Binary Assets in Workspace:** ~177 MB of `.blend`, `.blend1`, `.glb`, and `.png` files sit in the workspace root. Putting these into a mobile app repo without separation will bloat clones and risk accidental bundling into iOS/Android builds.
3. **Uncleaned Asset Artifacts:** `3d/web/old/` (59 files), `3d/renders/_checks/` (16 files), `3d/scripts/__pycache__/` (9 `.pyc` files), `3d/langlearn_characters.blend1` (23.8 MB backup), and `concept-art/_to_delete/` (3 duplicate `.jpg` files) remain in the tree.
4. **Missing Referenced Design Artifacts:** `3d/README.md` states the WebP assets are *"used in the design system and the screen designs"*, but no design-system or screen-design files exist in this repository.
5. **Scope Drift in Existing Spec:** `what is langlearn.txt` prescribes a 1,000-level sci-fi RPG with 2.5D/3D planet maps and lore systems, which directly conflicts with the new MVP decision.

---

## 7. Security Findings

No authentication, API endpoints, or database exist to audit for vulnerabilities. When building the MVP from scratch, the following security controls must be enforced from day one:
- **No Client-Side AI Keys:** Never embed LLM provider API keys in the mobile app bundle. All AI calls (onboarding, assessment, lesson generation, answer correction, conversation) must go through a backend proxy.
- **Authentication & Token Hygiene:** Use established auth (e.g., Supabase Auth, Clerk, or Cognito) with short-lived access tokens, secure refresh-token storage (`expo-secure-store`), and server-side JWT verification on every protected route.
- **Rate Limiting & Cost Protection:** Enforce per-user rate limits and token/message quotas on AI endpoints to prevent abuse and runaway LLM billing.
- **Prompt Injection & Output Validation:** Validate all AI responses against strict schemas (e.g., Zod) before returning them to the client or persisting them to the database.
- **PII & Privacy:** Minimize stored PII, enforce row-level/user-scoped authorization so users can only read/write their own profiles, lessons, and conversation history.

---

## 8. Database Status

- **Current Status:** **Does not exist.** No schema files, ORM models, SQL migrations, or database configuration are present.
- **Minimum Required MVP Tables:**
  - `users` / `profiles` (user ID, native language, target language, current CEFR level A1–C2, learning goals, daily target, timezone)
  - `assessments` (placement test sessions, responses, evaluated CEFR score, skill breakdown)
  - `lessons` (user ID, topic, CEFR level, structured lesson JSON, completion status)
  - `exercises` & `exercise_attempts` (exercise type, prompt, user answer, AI correction/feedback, correctness)
  - `vocabulary_items` & `grammar_topics` (user-learned words/rules, mastery score, next review timestamp for spaced repetition)
  - `progress_daily` / `learning_stats` (XP, streak, lessons completed, minutes practiced)
  - `conversations` & `conversation_messages` (AI conversation practice threads, role, content, inline corrections)

---

## 9. AI Integration Status

- **Current Status:** **Does not exist.** No LLM SDKs, API clients, prompts, or structured output schemas exist (`what is langlearn.txt` only notes future structured JSON AI output as a concept).
- **Required MVP AI Capabilities:**
  1. **AI Onboarding:** Conversational or guided goal/interest capture producing a structured learning profile.
  2. **A1–C2 Assessment:** Adaptive or staged diagnostic (vocabulary, grammar, reading/writing) outputting a calibrated CEFR level and weak-area summary.
  3. **Lesson & Exercise Generation:** Generating structured JSON lessons (explanation + vocabulary + grammar rule + interactive exercises) tailored to the user's CEFR level and goals.
  4. **Answer Correction:** Evaluating free-text/sentence answers with clear grammatical explanations and natural phrasing alternatives.
  5. **Conversation Practice:** Role-play / free-chat tutor constrained to the user's CEFR level with optional inline corrections and vocabulary extraction.

---

## 10. UI/UX Status

- **Current Status:** **Does not exist in this repository.**
- **Reusable Visual Assets:** The 30 compressed `.webp` files in `3d/web/` (specifically `avatar_*.webp` at 21–41 KB and `portrait_*.webp` at 29–69 KB) are production-sized for mobile UI and can be used as optional AI tutor avatars (e.g., Lyra as the default tutor) without any 3D rendering overhead.
- **Note:** Any external Figma or screen designs referenced by `3d/README.md` are not present in `c:\Users\ahmet\Desktop\langlearn` and should be located or replaced with a clean, mobile-first MVP UI kit.

---

## 11. Testing Status

- **Current Status:** **0% — No tests exist.**
- **Missing Test Layers:**
  - Unit tests (CEFR scoring logic, streak/progress calculations, schema validators)
  - API integration tests (auth guards, DB persistence, mocked AI responses)
  - Mobile component / E2E smoke tests (onboarding → assessment → lesson → exercise → progress flow)

---

## 12. Production Readiness

**Current Readiness: 0% (Not Ready).**  
There is no runnable application, no backend, no database, no security boundary, and no test coverage.

---

## 13. Recommended Implementation Roadmap

To reach a production-oriented MVP cleanly without scope creep:

### Phase 0 — Repository & Asset Hygiene (1–2 days)
1. Initialize Git repository; move or archive `3d/` (`.blend`, `.glb`, `renders/`, `scripts/`) and `concept-art/` outside the mobile app build path, keeping only selected `3d/web/avatar_*.webp` / `portrait_*.webp` assets if desired for AI tutor personas.
2. Set up monorepo or clean two-folder structure (`apps/mobile` with Expo + TypeScript, `apps/api` or serverless backend + Postgres).
3. Configure linting, TypeScript strict mode, formatting, and test runner.

### Phase 1 — Foundation, Auth & Database (Week 1)
1. Provision PostgreSQL + migrations (e.g., Supabase or Prisma/Drizzle + Postgres).
2. Implement **Authentication** (sign up, sign in, session persistence, protected API middleware).
3. Implement **Personalized Learning Profile** API & basic profile screen (native/target language, goals, daily target).

### Phase 2 — AI Core: Onboarding & A1–C2 Assessment (Week 2)
1. Build backend AI gateway with strict structured-output validation, rate limiting, and logging.
2. Implement **AI Onboarding** flow to capture user goals, interests, and learning style.
3. Implement **Proficiency Assessment (A1–C2)** diagnostic and store calibrated CEFR level on the user profile.

### Phase 3 — Lessons, Exercises, Grammar/Vocab & AI Correction (Weeks 3–4)
1. Implement **AI-Generated Lessons** (structured JSON curriculum units tailored to CEFR level + goals).
2. Implement **Grammar and Vocabulary Learning** views (word cards, grammar notes, saved vocab list).
3. Implement **Interactive Exercises** (multiple choice, fill-in-the-blank, sentence construction, short written response).
4. Implement **AI-Powered Answer Correction** with clear error explanations and suggested natural phrasing.

### Phase 4 — Progress Tracking & AI Conversation Practice (Week 5)
1. Implement **Learning Progress Tracking** (daily streak, completed lessons, vocab/grammar mastery, CEFR progression).
2. Implement **AI Conversation Practice** (CEFR-adapted chat tutor with inline grammar/vocab feedback).

### Phase 5 — QA, Hardening & Launch Prep (Week 6)
1. Add unit + integration tests for core flows and AI schema validation.
2. Security & cost audit (rate limits, token caps, authz checks, error boundaries).
3. TestFlight / Google Play Internal Testing build, crash reporting, and production deployment.

---

## 14. Estimated Remaining Work Until MVP Launch

- **Remaining Effort:** **100% of software engineering remains** (asset creation for optional tutor avatars is already done).
- **Estimated Timeline:** **~5–6 weeks** for a focused full-stack / mobile engineer (or small team) using managed auth/DB (e.g., Expo + TypeScript + managed Postgres/Auth + structured LLM APIs), assuming strict adherence to the 10-feature MVP scope and deferring all 3D/universe/gamification features to post-MVP releases.
