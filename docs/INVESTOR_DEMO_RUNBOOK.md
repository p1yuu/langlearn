# Investor Demo Runbook

## Start

From the repository root in PowerShell:

```powershell
.\scripts\start-investor-demo.ps1
```

The launcher filters credential-bearing Supabase startup lines instead of printing keys to the terminal.
On a cold Expo/Metro start, the launcher waits up to 60 seconds for port 8082 while the first web bundle is compiled.

For a physical phone with Expo Go, run this in a second terminal:

```powershell
.\scripts\start-investor-phone.ps1
```

Keep the phone on the same Wi-Fi, then scan the QR code printed by Expo. The phone launcher automatically replaces localhost with the computer's active LAN address for Supabase.

Open [LangLearn](http://localhost:8082). The script starts the isolated local Supabase stack, applies migrations, starts Edge Functions, and starts Expo web on port 8082 when they are not already running.

To create/reset the synthetic investor account in the local database, run:

```powershell
npm run demo:seed
```

Demo sign-in: `investor-demo@langlearn.local` / `LangLearnDemo2026!`

## Recommended sequence

1. Create or sign in to a local synthetic account.
2. Choose English, select Career development, and choose General English.
3. Complete the short placement assessment.
4. Open Learn, start the open lesson, answer one item correctly and one incorrectly, and show feedback.
5. Return to Home and show XP, streak, daily goal, and next lesson.
6. Open Learn and switch to Medical, Software & IT, or Business.
7. Show the changed field vocabulary and professional scenario, then reload to demonstrate persistence.
8. Open AI Tutor and ask for a field-specific role-play prompt.
9. Show Vocabulary SRS, Writing, Speaking, Progress, Profile, and Premium boundary screens.

## Safe demo boundaries

Use synthetic data only. The local mock AI provider is labeled in the demo documentation; do not claim it is a hosted model. Premium is a local non-checkout screen.
