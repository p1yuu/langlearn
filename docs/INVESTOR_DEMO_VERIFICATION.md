# Investor Demo Verification Evidence

| Area | Evidence | Result |
|---|---|---|
| Startup | Expo web on `localhost:8082`; local Supabase stack | PASS |
| Learning field | Chrome UI: General → Medical; vocabulary changed to symptom/dosage/medical history | PASS |
| Persistence | Reloaded `/learn`; Medical path remained selected | PASS |
| Unit/mobile tests | `npm test` | 16 shared + 2 mobile passed |
| Database/RLS | `npm run test:db` | PASS |
| Edge Functions | `npm run test:functions` | PASS, mock AI mode |
| Field curriculum | `npm run test:fields` | PASS, 11 fields × 3 units × 15 lessons × 45 exercises |
| General pathway | Chrome UI: General English shows 3 dedicated units and gated 15-lesson path | PASS |
| Daily quests | Chrome Home UI: quest progress derived from streak/XP and Continue quest action | PASS |
| Energy mechanic | Persisted `learning_streaks.energy_points`, daily refresh/completion replenishment, Home indicator | PASS |
| Leaderboard | Authenticated RPC + Chrome Progress UI, ranked by persisted XP/streak without email exposure | PASS |
| Vocabulary review completion | Chrome UI: final SRS card shows Review complete and scheduled next interval | PASS |
| Lint | `npm run lint` | PASS, 0 errors |
| Android export | `npm run export:android` | PASS, 1,443 modules |
| Phone LAN runtime | `start-investor-phone.ps1`; Expo QR `exp://192.168.1.106:8083`; LAN Supabase URL embedded in native bundle | PASS |
| Progress visuals | Chrome render inspection: proficiency ring, skill radar, mastery bars; no visible SVG warning after fix | PASS |

## Known external gates

Hosted Supabase/Auth, real hosted AI credentials, physical microphone/audio, billing, legal review, and store submission require external credentials or devices and are not represented as locally verified.
