# LangLearn V1.1 — AI Teacher 2.0 Documentation

## 1. Authorized Student Context Injection

`buildCompactStudentContext()` (`supabase/functions/_shared/learning-context.ts`) fetches a minimal, server-authorized context summary for `auth.uid()`:
- Current & verified CEFR level (`A1`–`C2`)
- Active learning path title & goal
- Top 4 unresolved `user_weak_areas`
- Last 3 unresolved `student_mistakes`
- Skill mastery summary & due vocabulary count

This ensures the AI Teacher adapts explanations to the student's real level without sending bloated raw conversation history.

## 2. Teaching Modes

`ai-tutor` supports 7 explicit V1.1 modes (plus V1 aliases):
- `explain` — Level-calibrated concept breakdown
- `practice` — Guided exercises with Socratic hints (`socraticHint`)
- `conversation` — Natural dialogue constrained to CEFR level
- `grammar` — Rule-focused instruction with examples
- `vocabulary` — Contextual word usage and collocations
- `revision` — Targeted review of weak areas and recent mistakes with Socratic guidance
- `exam_prep` — IELTS/TOEFL register & structure coaching (explicitly noting practice feedback is not an official exam score)

## 3. Structured 6-Step Mistake Explanation

When a mistake is detected, `AiTutorReplySchema` enforces `mistakeBreakdown`:
1. `exactError`
2. `whyIncorrect`
3. `correctedVersion`
4. `underlyingRule`
5. `newExample`
6. `verificationQuestion`

## 4. Teaching Memory & Safety

- `ai_conversations.context_summary` stores compact rolling teaching memory, paired with only the last 6 `ai_messages`.
- Model outputs are strictly validated via `AiTutorReplySchema` (Zod); model responses can never execute SQL, alter permissions, or modify quotas.
