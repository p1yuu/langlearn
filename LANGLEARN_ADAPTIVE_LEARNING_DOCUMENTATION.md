# LangLearn V1.1 — Adaptive Learning & Spaced Repetition Documentation

## 1. Transparent Mastery Model (`packages/shared/src/adaptive.ts`)

Each `(user_id, language_id, skill_area, objective_key)` tracks:
- `mastery_score` (`0..100`)
- `accuracy_rate`, `attempts_count`, `recent_score` (EMA $\alpha = 0.4$ with time decay after 2 inactive days), `historical_score`
- `difficulty_level` (`1..5`), `confidence_score` (`0..1`)
- `consecutive_successes`, `consecutive_failures`

### Anti-False-Mastery Safeguards
- **1 attempt:** Mastery capped at `55%`
- **2 attempts:** Mastery capped at `72%`
- **3+ attempts:** Full `0..100` range unlocked
- **Adaptive Difficulty:** 3 consecutive successes with mastery $\ge 75\%$ advances difficulty (`+1`); 2 consecutive failures reduces difficulty (`-1`, `easier_practice`); 3+ failures triggers `prerequisite_revision`.

## 2. FSRS-Inspired Spaced Repetition (`packages/shared/src/srs.ts`)

- **States:** `new` → `learning` → `review` → `mature` (or `forgotten` on rating `1`).
- **Ratings:** `1` (Again), `2` (Hard), `3` (Good), `4` (Easy).
- **Active Recall Gate:** Recognition-only reviews cap mastery at `70%` and cannot promote a card to `mature`. Active recall (`recall` or `sentence_construction` with rating $\ge 3$) + stability $\ge 14$ days + `reps >= 3` is required for `mature`.
- **Forgotten Cards:** Rating `1` resets `reps = 0`, increments `lapses`, reduces stability (`* 0.35`, min `0.25` days), and schedules rapid re-review.
