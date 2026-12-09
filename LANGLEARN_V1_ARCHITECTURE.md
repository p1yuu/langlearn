# LangLearn V1 — System Architecture

## 1. High-Level Architecture

LangLearn V1 uses a clean, modular monorepo split into three layers:

1. **Mobile Client (`apps/mobile`)**: Expo SDK 58 + React Native 0.88 + TypeScript + Expo Router + TanStack Query + Zustand + React Hook Form + Zod.
2. **Shared Domain Package (`packages/shared`)**: Canonical CEFR constants (`A1`–`C2`), language metadata (`en`, `de`, `es`, `fr`, `tr`), Zod AI response schemas, and interface localization (`i18n`).
3. **Backend & AI Engine (`supabase/`)**: PostgreSQL 17 with 9 ordered migrations, Row Level Security (RLS), atomic PL/pgSQL RPCs, Supabase Auth, and 6 Deno Edge Functions.

```
[Expo Mobile App]
   │  ├── Auth & Session (Supabase Auth + expo-secure-store)
   │  ├── Direct RLS-Protected Queries (profiles, curriculum, progress)
   │  └── HTTPS + Bearer JWT ──▶ [Supabase Edge Functions]
   │                                  ├── requireAuth() + Minute Rate Limit
   │                                  ├── consume_ai_quota() RPC
   │                                  ├── Provider Abstraction (Mock | OpenAI | Anthropic | Gemini)
   │                                  ├── Zod Schema Validation + Retry/Timeout
   │                                  └── Service-Role Scoped DB Persistence
   ▼
[PostgreSQL 17 + RLS]
```

## 2. Mobile Application Structure (`apps/mobile`)

- `app/_layout.tsx` — Root `QueryClientProvider`, `ThemeProvider`, Supabase `onAuthStateChange` listener, and `AuthGate` route protection.
- `app/index.tsx` — Welcome screen with independent interface-language switcher (`en`, `de`, `es`, `fr`, `tr`).
- `app/(auth)/login.tsx`, `register.tsx`, `forgot-password.tsx` — Validated authentication flows.
- `app/onboarding/language.tsx`, `goals.tsx`, `placement.tsx` — Language selection (with transparent `content_status`), goal/commitment setup, and A1–C2 placement assessment.
- `app/(tabs)/home.tsx` — Dashboard with streak, XP, daily goal, active plan, and next-lesson CTA.
- `app/(tabs)/learn.tsx` — Personalized learning path, modules, and lessons.
- `app/lesson/[id].tsx` — Lesson content, TTS audio playback (`expo-speech`), interactive exercises (multiple choice, fill-in-blank, reading, listening, writing, speaking prompts), AI answer evaluation, and completion RPC.
- `app/(tabs)/tutor.tsx` — AI Tutor chat (`tutor`, `grammar_help`, `conversation_practice`) with Lyra avatar (`assets/tutor-lyra.webp`), grammar tips, and follow-up prompts.
- `app/(tabs)/progress.tsx` — Streaks, XP, weak areas, saved vocabulary, and placement history.
- `app/(tabs)/profile.tsx` — Account details, daily AI quota display, light/dark/system theme switcher, interface language switcher, and sign out.

## 3. Multilingual Separation

- **Interface Locale (`interface_language_code`)**: Controls UI copy via `packages/shared/src/i18n.ts` (`getInterfaceStrings`).
- **Target Learning Language (`user_language_profiles.language_id`)**: Controls placement tests, curriculum, lessons, vocabulary, and AI tutor prompts.
- Each language in `public.languages` tracks `content_status` (`full`, `partial`, `ai_dynamic`, `coming_soon`) and `available_levels` honestly.

## 4. Preserved Legacy Assets

Original non-MVP files (`what is langlearn.txt`, `3d/`, `concept-art/`, `LANG_LEARN_RECOVERY_AUDIT.md`) are preserved on disk and excluded from Git/app bundles via `.gitignore`. Only `3d/web/avatar_lyra.webp` (20.8 KB) was copied to `apps/mobile/assets/tutor-lyra.webp` for the AI Tutor avatar.
