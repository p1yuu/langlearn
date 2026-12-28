# LangLearn Investor Demo Status

Updated: 2026-12-27

## Current verdict

**Investor demo ready with disclosed limitations** for the bounded local environment.

The app launches at `http://localhost:8082` with local Supabase services and a mock AI provider. The active learning field is persisted in `user_language_profiles.learning_field_code`; Learn switches the actual catalog, roadmap, exercises, vocabulary, scenario, and AI context when the learner changes fields.

## Verified in this run

- Local Supabase migration applied, including learning-field persistence.
- Learn screen visually inspected in Chrome.
- General → Medical switch displayed patient vocabulary, scenario, and recommendation context.
- Medical roadmap displayed 3 units, 15 lessons, 45 field exercises, and mastery-gated locks.
- Medical lesson opened with a patient scenario, symptom vocabulary, multiple choice, fill-blank, and speaking exercises.
- General English roadmap displayed 3 dedicated units, 15 lessons, and locked progression.
- Home displayed calculated Daily Quests from persisted lesson/XP activity.
- AI Tutor returned a Medical English-specific response and field vocabulary context.
- Field catalog verification passed for 11 specialized fields: 33 units, 165 lessons, 495 exercises.
- Reloaded `/learn`; Medical selection and content remained visible.
- Completed the browser Vocabulary SRS review flow; the final card now ends with a clear Review complete screen and scheduled next interval instead of looping the deck counter.
- Added a persisted, non-blocking 0–5 energy mechanic to the streak record; daily activity refreshes it and new lesson completion replenishes it.
- Added a privacy-conscious local cohort leaderboard backed by an authenticated RPC and persisted XP/streak values.
- Fixed the launcher cold-start race: it now waits up to 60 seconds for the first Expo web bundle instead of failing after a fixed 8-second delay.
- Added a physical-phone Expo Go launcher with LAN-aware Supabase configuration (`exp://192.168.1.106:8083`).
- Replaced the text-heavy progress presentation with a proficiency ring, skill radar, metric tiles, and colored mastery bar chart; visually inspected the rendered screen and removed the SVG `transform-origin` warning toast.
- Shared tests 16/16 passed; mobile tests 2/2 passed.
- Database/RLS integration passed.
- Edge Function/AI E2E passed in local mock mode.
- Expo lint passed with zero errors.
- Android export passed: 1,443 modules and 46 assets.

## Disclosed limitations

- AI responses are local mock-provider responses unless a supported provider is explicitly configured.
- Speaking uses the existing mock-STT path in the local browser; physical microphone acceptance is not claimed.
- Billing and production deployment are not part of the local demo.
- General English continues to use the existing CEFR catalog; specialized fields use the new field-specific catalog with 3 units × 5 lessons and 3 exercises per lesson.
- The leaderboard is local/demo-cohort only; physical microphone pronunciation scoring is not claimed because no microphone/STT provider is configured.
