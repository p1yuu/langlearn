# LangLearn — Directive 202 CX Defect Register

## Closed

### LL-CX-202-001 — Shared Input label ordering

Input labels could be lost when spread props followed the accessibility label. Fixed by applying `accessibilityLabel` after props. Typecheck, lint and browser login/register verification passed.

### LL-CX-202-002 — Forgot-password link semantics

The visible login recovery action was generic in the accessibility tree. Fixed with link role and label. Browser verified `link "Forgot password?"` and `/forgot-password` navigation.

### LL-CX-202-003 — Onboarding option semantics

Goal cards, time/level pills and placement options were not named controls. Added button roles, labels and selected states. Browser verified named controls and a completed synthetic placement flow.

## Open / not fabricated

- Physical device and microphone acceptance: UNVERIFIED / EXTERNAL GATE.
- Real AI/STT provider comparison, subscription and quota E2E: UNVERIFIED / EXTERNAL GATE.
- Formal WCAG audit and full translation/content review: UNVERIFIED.
- Educational efficacy and willingness-to-pay: UNVERIFIED.
