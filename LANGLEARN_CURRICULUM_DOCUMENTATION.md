# LangLearn V1.1 — English A1–C2 Curriculum Documentation

## 1. Hierarchy

`CEFR Level (A1–C2)` → `Learning Domains (7)` → `Curriculum Units` → `Lessons` → `Learning Objectives` → `Exercises` → `Evaluations`

## 2. Seeded English A1–C2 Coverage (`supabase/seed.sql`)

| CEFR | Domain | Unit / Lesson | Prerequisite | Exercise Types |
| --- | --- | --- | --- | --- |
| **A1** | Grammar | Daily Routines & Present Simple | — | `multiple_choice`, `fill_blank` |
| **A1** | Functional Communication | Polite Requests at a Cafe | A1 Grammar | Dialogue + TTS |
| **A2** | Grammar | Talking About Yesterday | A1 Grammar | `sentence_order` |
| **B1** | Reading | Present Perfect vs. Past Simple | A2 Grammar | `error_correction` |
| **B2** | Writing | Balanced Opinion Paragraphs | B1 Reading | `writing_prompt` |
| **C1** | Listening | Detecting Hedging & Speaker Stance | B2 Writing | `listening_comprehension` |
| **C2** | Speaking | Executive Summary & Persuasion | C1 Listening | `speaking_prompt` |

## 3. Multilingual & Exam Prep Separation

- Interface localization (`en`, `de`, `es`, `fr`, `tr`) remains decoupled from the target learning language.
- `ielts_prep` and `toefl_prep` goals have `pathway_type = 'exam_prep'` and explicit `exam_disclaimer` text clarifying that automated practice scores are not official IELTS/TOEFL scores.
- Content availability per language continues to be tracked honestly via `languages.content_status` and `available_levels`.
