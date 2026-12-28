# LangLearn defect register

Updated during the current investor-demo hardening pass.

| Area | Defect | Root cause | Correction | Verification |
| --- | --- | --- | --- | --- |
| Conversational onboarding | Turkish skill answer was ignored and “yazılımcıyım” was misread as writing priority. | Mock extraction used a truthy empty object and overly broad `yaz`/`oku` fragments. | Skill extraction now requires the daily-budget step and uses complete Turkish/English skill phrases. | Authenticated runtime journey: objective → 15 minutes → speaking/listening produced `{ speaking: 1, listening: 1 }`. |
| Conversational onboarding | An incomplete profile could be confirmed. | Confirm endpoint persisted any current profile without checking required fields. | Confirm now returns `409 PROFILE_INCOMPLETE` until objective, domain, daily time and skill priorities exist. | Authenticated runtime call with only “Merhaba” returned HTTP 409. |
| Conversational onboarding | English interface users saw a Turkish welcome message. | Mobile welcome copy was hard-coded. | Welcome copy now follows `interfaceLocale` for English, Turkish, German, Spanish and French. | Typecheck/lint passed; locale-specific copy is selected at screen initialization. |
| New-account routing | Email-confirmed users were routed to the legacy language picker and skipped conversational onboarding. | Login always replaced the route with Home; Home setup CTA pointed at the old flow. | Login checks `profiles.onboarding_completed`; incomplete users go to `/onboarding/conversation`. Home setup CTA uses the same route. | Typecheck/lint passed; route logic is covered by the authenticated application path. |
| Lesson progression | A client could call the completion RPC for a locked lesson. | Prerequisites were calculated only in the mobile client. | Authoritative RPC now checks every prerequisite and its minimum score. | Direct authenticated RPC call returned HTTP 400 `PREREQUISITE_NOT_MET`; a valid prerequisite then returned HTTP 200. |
| Lesson progression | Failed lessons were stored as completed and counted in totals. | Completion RPC always inserted `status = completed`. | Scores below each lesson’s `min_pass_score` now remain `in_progress`; totals increase only after a pass. | Runtime calls at 50% and 85% showed totals unchanged then incremented. |
| Lesson progression | Invalid score/XP/practice-minute payloads were accepted by the RPC. | No server-side input range checks existed. | RPC validates score 0–100, XP 0–1000 and practice time 1–180 minutes. | Score 120 returned HTTP 400 `INVALID_SCORE`. |
| Navigation | Back navigation could warn when a lesson had no history entry. | Lesson close action depended on an unconditional back action. | `router.canGoBack()` guards `router.back()` and falls back to the Learn route. | Source inspection and runtime navigation path verified the guarded branch. |

## Runtime evidence

- `http://localhost:8082/learn` returned HTTP 200 after the local demo stack restart.
- Chrome inspection showed Home with Business English personalization, Learn with open/locked lesson states, and the five-tab mobile navigation.
- `npm run typecheck` passed.
- `npm run lint` passed.
- `npm run test:mobile` passed: 1 suite, 3 tests.
- `git diff --check` passed.
- Local migrations through `20261223000300` are applied.

## External / pre-existing gate

`npx supabase db lint --local` still reports a pre-existing local Supabase extensions issue: `extensions.apply_pg_net_grants` references the unavailable `extensions.grant_pg_net_api_access(name, regprocedure[])`. It is outside the LangLearn public schema and was present before this pass; it was not changed as part of the product fixes.

