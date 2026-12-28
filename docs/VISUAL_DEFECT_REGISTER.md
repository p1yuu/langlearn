# LangLearn visual defect register

## Active audit

| ID | Screen | Defect / root cause | Correction | Verification |
| --- | --- | --- | --- | --- |
| VA-001 | Home / mobile | Words, Speak and Tutor quick-action labels were clipped below the ScrollView viewport behind the native tab bar. Root cause: shared ScrollView bottom padding was smaller than the tab bar/safe-area region. | Increased shared `Screen` bottom content padding to 196 px so the final interactive row can scroll fully above the tab bar. | Verified on Android at 360×800, 390×844 and 430×932; all labels are fully visible in the initial viewport. |
| VA-002 | Home / short mobile | On 360×800 and 390×844, the fixed-height learning path pushed the CTA and quick actions below the first viewport. | Made the path canvas responsive to device height: 260 px on short phones, 300 px on medium phones and 380 px on larger phones, preserving all map nodes. | Verified with screenshots `visual-home-responsive2-360-800.png`, `visual-home-responsive2-390-844.png` and `visual-home-responsive2-430-932.png`. |
| VA-003 | Lesson / Android back | A second Android back press at the app root opened the Expo development host error screen. This is expected development-host exit behavior; the first back press correctly returned from the lesson. | No product code change; recorded as an environment-only observation and excluded from production defect count. | First back from lesson returned to Home; fresh app launch restored the app. No JS exception or native crash was logged. |
