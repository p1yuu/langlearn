# Hook traceability

| Hook | Existing source reused | New contract |
|---|---|---|
| Personal Learning DNA | placement, skill mastery, exercise records | `buildLearningDna` with minimum evidence threshold |
| Mistake Intelligence | answer evaluation and correction records | `aggregateMistakes` with category, sources, provider/review status |
| Memory Guardian | `scheduleVocabularyReview` and stored dates | bounded overdue/due/upcoming projection |
| Conversation Lab | scenario screens and AI tutor boundary | approved scenario catalogue; scripted/live mode remains explicit |
| Goal-to-Fluency Roadmap | learning paths, lessons, weak areas | non-destructive `buildRoadmap` |
| Learning Value Calculator | study target UI | `calculateLearningValue` arithmetic |
