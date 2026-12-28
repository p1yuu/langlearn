# LangLearn V1

An AI-powered, multilingual language-learning platform built with **React Native (Expo SDK 58)**, **TypeScript**, **Supabase (PostgreSQL + Auth + Edge Functions)**, and a **provider-independent AI Teaching Engine** with full local mock mode.

## Key Features (V1)
- **Authentication & Security:** Email/password registration, login, password recovery, `expo-secure-store` token persistence, and PostgreSQL Row Level Security (RLS).
- **Multilingual Architecture:** Supports learning English, German, Spanish, French, and Turkish, with interface localization (`en`, `de`, `es`, `fr`, `tr`) kept separate from the target learning language.
- **A1–C2 Placement Assessment:** Evaluates grammar, vocabulary, reading, and writing, distinguishing self-estimated proficiency from AI-verified CEFR placement.
- **Personalized Learning Plan:** Generates CEFR-aligned modules and lessons based on proficiency, goals, daily time commitment, and weak areas.
- **Interactive Lessons & Exercises:** Explanation cards, reading/audio scripts (TTS via `expo-speech`), vocabulary, grammar, reading, listening, writing, and speaking practice with AI answer evaluation (`none` / `minor` / `major` error severity).
- **AI Tutor:** Conversational tutor (`Tutor`, `Grammar Help`, `Conversation Practice`) with context memory, grammar tips, and vocabulary highlights.
- **Progress & Adaptive Learning:** Atomic XP/streak tracking (`record_lesson_completion` RPC), spaced-repetition vocabulary, and weak-area tracking.

## Prerequisites
- **Node.js** >= 22 (tested on v25.7.0) and **npm** >= 10
- **Docker** (for local Supabase PostgreSQL, Auth, and Edge Runtime)

## Local Setup & Run Commands

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start local Supabase (PostgreSQL, Auth, Migrations, Seed Data)**
   ```bash
   npx supabase start
   ```
   > Local API URL: `http://127.0.0.1:56421` (configured in `supabase/config.jsonc` to avoid default port collisions).

3. **Serve Edge Functions (Mock AI Mode — no external API key required)**

### Reproducible local release

The local release workflow is intentionally explicit and local-only:

```bash
npm run release:local
```

It resets the disposable local Supabase database, synchronizes the original curriculum, records content validation, and runs the V1.2 scenario suite. The optional local model provider uses `AI_PROVIDER=ollama`, `AI_MODEL=qwen3:1.7b`, and `OLLAMA_BASE_URL=http://host.docker.internal:11434`; mock mode remains the deterministic default.
   ```bash
   npx supabase functions serve --no-verify-jwt --env-file .env.example
   ```

4. **Start the Mobile App (Expo)**
   ```bash
   npm run dev:mobile
   # or directly:
   npm run web
   npm run android
   npm run ios
   npm run export:android
   ```

## Verification & Test Commands
```bash
npm run typecheck       # TypeScript strict check for packages/shared and apps/mobile
npm run test            # Jest unit & React Native Testing Library tests
npm run test:db         # Live PostgreSQL + Auth + RLS + RPC integration tests
npm run test:functions  # Live Edge Functions + AI Engine E2E tests (requires functions serve)
```
