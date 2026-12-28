# LangLearn visual acceptance — current cycle

Date: 2026-12-28

## Runtime evidence

- Web runtime launched from `apps/mobile` on `http://localhost:8082`.
- Home, Learn, Lesson, Vocabulary, Speaking, Writing, AI Tutor, Profile and Premium were opened in the running app.
- Lesson interaction verified: option selection, answer checking, teaching-first content, feedback, and progress state.
- Learning-world interaction verified: switching General → Business changes the local environment illustration and curriculum content.
- Arabic interface verified in Profile: translated navigation labels appear and the shared screen direction changes to RTL; interface restored to English after the check.
- Browser console error logs were empty for the inspected Lesson, Vocabulary, Speaking, Writing, Tutor and Premium tabs.
- A fresh Home bundle after the animation-driver fix produced no warning or error entries.

## Visual checkpoints inspected

| Screen | Evidence observed | Result |
| --- | --- | --- |
| Home | Warm background, centered mobile column, green lesson banner, large Lango, winding path, nodes and reward chest | Pass |
| Learn | Field selector, illustrated environment scene, connected lesson nodes, lock/check states and checkpoint reward | Pass |
| Lesson | Lango teaching header, local grammar illustration, teaching block before assessment, audio controls and tactile options | Pass |
| Vocabulary | Word Garden hero, Lango, review counter and word card | Pass |
| Speaking / Writing | Studio hero, Lango and local educational illustration before the active task | Pass |
| Tutor / Profile / Premium | Lango-led visual headers and reduced administrative density | Pass |

## Local asset coverage

- `LangoMascot` supports idle, wave, think, celebrate, teach, talk, jump, encourage and dance moods.
- `LearningEnvironmentArt` provides local scenes for General, Business, Medical, Software, Cybersecurity, Tourism and Academic worlds.
- `EDUCATIONAL_ILLUSTRATIONS` contains 21 named local SVG lesson anchors.
- Treasure chest and reward art remain local SVG assets.

## Verification commands

```text
npm run typecheck
npm run lint
npm test -- --runInBand
```

All three checks passed in the current cycle: 16 shared tests and 2 mobile tests.

## Screenshot evidence

- Runtime captures were visually inspected at 390×844 and 430×932 for Home; the 390×844 Lesson capture was also inspected.
- The 768×1024 and 1440×900 viewport overrides were exercised and the updated Home hierarchy remained centered and responsive.
- A desktop Home capture, Lesson capture and Premium capture were visually inspected in the QA session.
- The supplied reference image was inspected as the before/design target; the runtime captures show the implemented LangLearn composition with the same path, mascot and reward language rendered from local SVG assets.
- The 390×844 Placement Assessment screen was relaunched after the final redesign. Its STEP 3 hero, Lango teaching mascot, answer controls, progress state and submit action rendered without overflow. Authenticated login-route navigation correctly returned to Home, and the fresh placement bundle reported no warning/error logs. Login, registration and password-recovery screens now share the Lango-led visual language while retaining their existing Supabase form behavior.
- Rejection-cycle follow-up: generated original shaded Lango character assets were added for wave, teaching and celebration poses. Home now has a responsive desktop shell with left navigation, center learning world and right quest/stat rail; mobile keeps bottom navigation. Lesson nodes are positioned on a winding SVG trail, and Business, Medical, Software and Tourism labels change to field-specific lesson chapters. Runtime screenshots were inspected at 1440×900 and 390×844; the final runtime console had no warnings or errors.
- Asset-first design pass: added `world-business-premium.png`, an original high-fidelity business learning-world scene with an office, café, professionals, garden, bridge and continuous path. The Business trail now uses the scene as its full map background with readable node surfaces. The 390×844 retest confirmed all node labels remain inside the viewport; 1440×900 confirmed the desktop three-column composition.
- Motion-reference integration: inspected the supplied `LangLearn_Motion_Paketi.zip`, SVG screens, animated mascot/vector layers, HTML prototype, GIF and MP4 motion study. The reference contract is now reflected in the native mascot layer: 3.2s breathing, 3.8s greeting/teaching sway and a 900ms reward beat, while the existing product assets and onboarding/data flows remain intact. The supplied motion package is retained under `.runtime/motion-reference` as the design source for future lesson-state animation work.
- Final motion QA: `npm run typecheck`, `npm run lint` and `npm test -- --runInBand` passed after the motion update. The running Home screen was checked at 390×844 and desktop width; Business trail labels, path nodes, premium scene, mascot and mobile navigation remained within bounds.
- Duolingo-style learning-path pass: the mobile Home surface now follows a single guided path with a course selector/resource bar, unit band and guidebook, five sequential level nodes, active/completed/locked states, an in-path reward chest and a single next-lesson action. The visual hierarchy intentionally omits the Duolingo brand and uses LangLearn’s own course content and colors. Verified at 390×844; the first active node routes to onboarding when the profile has not completed setup.

## Clean-room reconstruction follow-up

- Field propagation fix: placement and plan generation now pass the selected learning field through the API and Supabase functions. The mock/offline curriculum and lesson generator also produce field-specific vocabulary, scenarios and examples.
- Catalog fallback fix: users with a selected field can open the active catalog lesson directly from the guided Home path even when a generated curriculum has not yet been persisted.
- Business runtime journey verified at mobile viewport: Home → Business English path → `Meeting agendas` lesson. The lesson displayed a business-specific sentence, vocabulary prompt and the Lango mascot.
- Teaching-first lesson journey verified: `LEARN THIS` → `SEE IT IN CONTEXT` → `PRACTICE` → `CHECK YOUR IDEA` → `WHY THIS WORKS` → `REVIEW IT`. A wrong answer produced an explanation and corrected answer, and the next exercise reset its input state.
- Verified animated character states in the journey: `teach`, `think` and `encourage`; speech controls remain available on teaching, example and exercise prompts.
- Motion evidence: `artifacts/langlearn-runtime-motion-clean.mp4` is an 8-second H.264 desktop capture of the running lesson. The accompanying crop attempt (`artifacts/langlearn-runtime-clean-preview.png`) includes desktop context and is retained as raw evidence rather than presented as a device-only capture.
- Full onboarding runtime verified: native-language-first English selection, Career & Business goal, Business field, daily commitment, A1 self-estimate, five-question placement assessment, assessment result and personalized plan generation all completed successfully. The generated path returned to Home with Business English content.
- Persistence runtime verified: the generated first Business lesson completed at 97%, awarded 39 XP and a 2-day streak, and returned to the learning world. Home then showed the first node as `completed`, the next node as `start`, and progress as 20%. Progress showed 2 lessons, 77 XP, 2-day streak and the `First Step` achievement.
- Learning map fix: the Learn screen now prefers the persisted active plan when available and normalizes completed/unlocked state from lesson progress, so generated lesson IDs and catalog-template IDs no longer display contradictory progression.
- Native-device audit: Android SDK, ADB and the `lang_avd` emulator were found and booted. The initially installed package was an older APK and was not accepted as evidence. The current source was then built successfully as a debug APK after shortening native CMake dependency paths in an isolated build copy, installed on the emulator, and launched with the Metro bundle. The current onboarding and account-entry screens were inspected at runtime: LangLearn header, Lango guide, native-language choices, account actions, registration form and validation-ready fields were visible. Evidence: `artifacts/langlearn-android-current.png`, `artifacts/langlearn-android-register.png` and `artifacts/langlearn-android-debug.apk`.
- Desktop interaction fix: the left desktop navigation now uses real route buttons for Home, Learning path, Word garden, AI tutor and Progress. The Today&apos;s Quests lesson count is derived from persisted progress instead of a fixed placeholder.
- Field-switch runtime verified: switching from Business to Medical changed the environment to clinics/hospitals, replaced the map with Medical catalog lessons such as `Welcoming a patient`, and opened a lesson with a Medical English scenario and symptom-specific dialogue. The active Business plan is now ignored when its field does not match the selected field.
- Audio control runtime verified: activating a lesson Listen control changed Lango to the `speaking` state and exposed the pronunciation control. System-loopback audio capture is unavailable in this model environment, so the audible waveform itself is not claimed as recorded evidence.
- Android local-network fix: native Supabase URLs pointing at `localhost`/`127.0.0.1` are normalized to the Android-emulator host alias `10.0.2.2`, while real LAN/production URLs remain unchanged. The current APK was reloaded from Metro, the registration request reached the local backend, and the app advanced to `Choose Language` without the previous connection-refused error. Evidence: `artifacts/langlearn-android-after-api-fix.png`.
- Android investor journey: after registration, the emulator completed native-language selection, Business field selection, daily commitment, placement assessment, personalized-plan creation, Business learning map, lesson introduction, context demonstration, grammar practice and correct-answer feedback. Evidence: `artifacts/langlearn-android-home-business.png`, `artifacts/langlearn-android-lesson-teach.png`, `artifacts/langlearn-android-lesson-demonstrate.png`, `artifacts/langlearn-android-lesson-practice.png` and `artifacts/langlearn-android-lesson-feedback.png`.
- Native motion evidence: a six-second Android screen recording was captured from the running lesson surface while the animated Lango lesson state was active: `artifacts/langlearn-android-motion.mp4`.
- Reproducible Android build: added `npm run android:build:windows`, which copies the repo to a short isolated build root, preserves the source dependency graph through junctions, runs Expo prebuild and assembles the debug APK. The command was executed successfully after the CMake path workaround and refreshed `artifacts/langlearn-android-debug.apk`.
- Final visual checkpoint: the current Business World map screenshot shows a passed first lesson with a checkmark, the next lesson as the active green node, subsequent lessons locked, the illustrated business environment and checkpoint reward in one coherent mobile composition.
- Speaking capture status: replaced the simulated recording button with `expo-audio` native capture. The Android emulator requested microphone permission, recorded for three seconds, stopped cleanly and displayed `Audio captured · 3s`; no fatal or React Native error appeared in logcat. Automatic speech-to-text is intentionally not claimed yet, so the transcript remains editable before evaluation. Evidence: `artifacts/langlearn-android-recording-live-final.png` and `artifacts/langlearn-android-recording-captured-final.png`.
- Full-project error audit: fixed learner-state leakage after sign-out, stale field-specific Home plans after switching fields, silent catalog failures, exercises-less lesson dead ends, and duplicate lesson content/exercises after partial generation retries. Added regression coverage for session reset and reran the complete validation suite.
- Final native verification: rebuilt and installed the current debug APK on `lang_avd`. After the Metro bundle finished downloading, the Business learning map rendered correctly and the final logcat scan contained no fatal exception, React Native JS error or script-loading failure. Evidence: `artifacts/langlearn-android-debug.apk` and `artifacts/langlearn-android-post-audit-final.png`.
- Deep-audit follow-up: onboarding completion is now persisted only after personalized-plan creation succeeds; sign-out clears the query cache and surfaces sign-out failures instead of silently leaving stale account data visible.
- Dependency/build follow-up: Expo 58.1.5, Jest Expo 58.0.18 and React Native SVG 15.16.2 are installed and verified. The Android short-path builder now selects any free one-letter root, avoiding a CMake codegen path failure when earlier temporary roots are occupied. The refreshed APK built successfully and rendered the Business Home map on the emulator. Evidence: `artifacts/langlearn-android-deep-audit-final.png`.
- Mandatory mobile visual audit: inspected the installed Android build at 360×800, 390×844 and 430×932. Fixed quick-action clipping through shared ScrollView bottom padding and made the Home path height responsive on short phones. Rechecked Home, Learn, Tutor, Progress, Profile, Vocabulary SRS, Speaking Practice and the complete teaching-first lesson flow including keyboard, audio controls, correct-answer feedback and completion state. Evidence: `artifacts/visual-home-responsive2-360-800.png`, `artifacts/visual-home-responsive2-390-844.png`, `artifacts/visual-home-responsive2-430-932.png`, `artifacts/visual-main-lesson-loaded-430.png`, `artifacts/visual-lesson-context-430.png`, `artifacts/visual-lesson-practice-430.png`, `artifacts/visual-lesson-feedback-scroll-430.png`, `artifacts/visual-speaking-record-430.png` and `artifacts/visual-lesson-flow-430.mp4`.
- Final rebuild verification: `npm run typecheck`, `npm run lint` and the full test suite passed after the responsive layout fix. The refreshed `artifacts/langlearn-android-debug.apk` installed successfully and launched on the emulator with no fatal exception or React Native JS error in the final log scan.
