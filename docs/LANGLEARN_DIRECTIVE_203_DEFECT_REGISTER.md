# LangLearn Directive 203 — Defect Register

| ID | Defect | Classification | Resolution |
|---|---|---|---|
| EDU-203-01 | Five-question assessment displayed “Verified C2 / 96%” | FIXED | Provider contract, persistence and UI now distinguish preliminary estimate from verification |
| EDU-203-02 | Historical rows could retain verified label | FIXED locally | Progress display hardened and migration clears verified level columns |
| EDU-203-03 | No direct regression for nullable verification | FIXED | Schema test asserts `verifiedLevel: null` and preliminary summary |
| CX-203-04 | Mistake lifecycle evidence was not previously demonstrated end-to-end | VERIFIED locally | Wrong answer, classification, explanation, targeted action and persisted Progress record re-run |
| CX-203-05 | SRS review lifecycle evidence was not previously demonstrated | VERIFIED locally | New vocabulary reviewed with Good; state and next review shown |
| EDU-203-06 | Comprehensive curriculum correctness review | PARTIAL | Representative content inspected; human curriculum review remains open |
| PROD-203-07 | Hosted Auth/RLS, real providers, devices and production recovery | EXTERNAL GATE | Not fabricated or enabled |
