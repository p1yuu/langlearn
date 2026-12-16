# LangLearn V1.2 — Global Curriculum & Content Intelligence Documentation

## 1. Expanded Domain & Scenario Architecture

LangLearn V1.2 expands the curriculum model to **11 learning domains**:
`grammar`, `vocabulary`, `reading`, `listening`, `writing`, `speaking`, `pronunciation`, `functional_communication`, `academic_english`, `business_english`, `exam_prep`.

And covers **13 real-world English scenarios**:
`introducing_yourself`, `shopping_ordering_food`, `traveling_airports`, `hotels_reservations`, `job_interviews`, `workplace_communication`, `meetings_presentations`, `negotiations`, `customer_support`, `university_life`, `academic_discussions`, `professional_emails`, `everyday_conversations`.

## 2. Global English A1–C2 Curriculum (`packages/shared/src/curriculum-v1-2.ts`)

| CEFR | Units | Lessons | Exercises | Domains & Scenarios Covered |
| --- | --- | --- | --- | --- |
| **A1** | 2 | 2 | 4 | `functional_communication` (`introducing_yourself`), `pronunciation` (`shopping_ordering_food`) |
| **A2** | 2 | 2 | 4 | `listening` (`traveling_airports`), `vocabulary` (`hotels_reservations`) |
| **B1** | 2 | 3 | 4 | `business_english` (`job_interviews`), `functional_communication` (`workplace_communication`), `writing` (`professional_emails`, `customer_support`) |
| **B2** | 2 | 2 | 2 | `speaking` (`meetings_presentations`, `negotiations`), `reading` (`university_life`) |
| **C1** | 1 | 1 | 1 | `academic_english` (`academic_discussions`) |
| **C2** | 1 | 1 | 2 | `exam_prep` (`everyday_conversations`) |
| **Total** | **10** | **11** | **17** | **All 6 CEFR levels, 13/13 scenarios** |

Every unit includes CEFR level, learning objectives, prerequisites, teaching explanation, examples, guided practice notes, independent exercises, assessment criteria, common mistakes, review recommendations, and a mastery-gated unlock threshold (`min_mastery_threshold >= 70%`, `75%` at C2).

## 3. Content Intelligence & Validation Pipeline (`packages/shared/src/content-validator.ts`)

`validateCurriculumCatalog()` enforces:
- CEFR-to-difficulty band consistency
- Non-empty teaching explanations, examples, assessment criteria, common mistakes, and review recommendations
- Exact answer-key matching for `multiple_choice` and `listening_comprehension` options
- Duplicate unit title, lesson title, lesson ID, and exercise prompt detection
- Prerequisite existence, DAG cycle detection, and no upward CEFR prerequisites
