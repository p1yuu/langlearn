# LangLearn clean-room mobile product specification

This document records independently implementable interaction patterns observed in publicly accessible language-learning products and the supplied LangLearn motion study. It is a product specification, not source-code or asset extraction.

## Product loop

`Choose language → choose goal and field → establish level → follow one guided path → learn a phrase → see it demonstrated → practice → assess → explain → review → earn XP and unlock the next step.`

## Screen contracts

| Screen | Purpose | Entry | Primary interactions | State transition | Motion |
| --- | --- | --- | --- | --- | --- |
| Language | Set the instructional language before any content | New account or incomplete onboarding | Choose a language, continue | Stores language and opens goals | 320 ms content entrance; Lango teaching state |
| Goals | Personalize motivation, field and daily commitment | Language selected | Choose goal, field, minutes, level | Saves selections and opens placement | Selected cards press inward; Lango explains choice |
| Placement | Establish a starting level without teaching a new lesson first | Goals saved | Answer supported questions, submit | Shows evidence summary and creates a plan | Progress bar advances; feedback enters from below |
| Home path | Make the next action unambiguous | Authenticated learner | Choose course, open active level, review guidebook, open reward | Active level opens lesson; completed level unlocks next | Path screen enters 320 ms; active level pulses gently |
| Lesson teach | Introduce a new phrase before testing | Active level | Listen, read translation/example, continue | Opens demonstration | Lango teaches; audio waveform responds |
| Lesson demonstrate | Show the phrase in an authentic context | Teach completed | Listen, replay, reveal translation | Opens practice | Context illustration fades in; speech bubble floats |
| Lesson practice | Let the learner assemble or select the answer | Demonstration completed | Select words/options, play prompt, check | Correct answer opens assessment; wrong answer opens explanation | Answer chip pops in; wrong answer tilts Lango |
| Lesson assess | Check transfer with a new but supported item | Practice completed | Answer, listen, submit | Opens explanation or review | Progress advances; feedback card springs in |
| Lesson explain | Make the correction useful | Assessment submitted | Read rule, compare corrected answer, listen again | Opens review | Explanation slides in 250 ms |
| Lesson review | Consolidate before completion | Explanation read | Retry, replay, continue | Completes lesson or repeats weakest item | Review card settles; completion uses 900 ms reward beat |
| Completion | Reward progress and point to the next action | Lesson passed | See score, XP, streak, continue | Invalidates progress and returns to path | Celebration, reward count-up, restrained confetti |
| Practice | Review previous weak items | Practice tab or reward | Vocabulary, speaking, writing | Records practice evidence | Small feedback reactions, no disruptive mascot takeover |

## Path model

- The home screen is a single vertical guided path, not a dashboard.
- A unit has a colored header, unit goal, guidebook affordance and a sequence of levels.
- Each level is a circular node with a progress ring. Completed nodes show a check, the next node is the only primary action, and future nodes are locked.
- Review, story/context and reward nodes may appear in the same path as lesson nodes.
- The path remains understandable with text labels hidden; the active node may expose a compact label and action.

## Educational invariants

- New beginner content never starts with an unsupported assessment prompt.
- New content follows `TEACH → DEMONSTRATE → PRACTICE → ASSESS → EXPLAIN → REVIEW`.
- The selected field changes lesson title, vocabulary, context, examples and exercise data; it is not a cosmetic label.
- Native-language explanation is available before the learner is asked to produce new English.
- Every audio control has a visible pressed state and uses the selected target-language locale.

## Character states

Lango is an original SVG character with independently animated breathing/body, tail, arm, head, eye and mouth layers. States are event-driven: idle, greeting, teaching, speaking, listening, thinking, encouraging and celebrating. Default timing follows the supplied motion study: 3.2 s breath, 4.7 s blink, 3.8 s wave, 0.9 s reward beat, 320 ms screen entrance. Reduced motion must disable loops without disabling content.

## Acceptance evidence

The implementation is accepted only after the actual mobile runtime demonstrates the onboarding journey, a field-specific path, a teach-first lesson, audio interaction, correct and incorrect feedback, completion reward and return to the unlocked path. Automated checks alone are insufficient.

## Public benchmark references

- Duolingo explains its guided path and interleaving model in its public home-screen redesign article: https://blog.duolingo.com/new-duolingo-home-screen-design/?region=central-and-eastern-europe
- The public help guide describes units, levels, lesson rings, XP, streaks and chests: https://duolingotest.zendesk.com/hc/en-us/articles/6448984613773-Guide-to-understanding-Duolingo-s-learning-path
