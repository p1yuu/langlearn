# LangLearn V1 — Security Audit

## 1. Security Controls Implemented

1. **Authentication & Token Storage:**
   - Mobile app uses Supabase Auth with `expo-secure-store` on iOS/Android (`apps/mobile/src/lib/supabase.ts`).
   - Every Edge Function validates the caller's Bearer JWT via `requireAuth(req)` (`supabase.auth.getUser()`), returning `401` on missing/invalid tokens.
2. **Row Level Security (RLS):**
   - Enabled on **all 26 tables** (`20261209000800_rls_policies_and_auth_bootstrap.sql`).
   - Verified via live cross-user tests (`scripts/test-db-and-rls.mjs`): User A cannot read User B's profile or streak, cannot mutate catalog tables, cannot raise their own `usage_limits`, and cannot invoke `record_lesson_completion` on User B's lesson.
3. **Server-Side API Key Isolation:**
   - `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are read exclusively in Deno Edge Functions (`_shared/env.ts`) and never exposed to `apps/mobile`.
4. **Rate Limiting & Usage Quotas:**
   - Per-user sliding minute rate limiter (`checkMinuteRateLimit`) + atomic DB daily quota (`consume_ai_quota` RPC, revoked from `anon`/`authenticated` and granted only to `service_role`).
5. **Input & AI Output Validation:**
   - All Edge Function inputs and all AI JSON outputs are validated with Zod schemas.
6. **Sanitized Logging:**
   - `_shared/logger.ts` redacts `authorization`, `apikey`, `api_key`, `*_api_key`, `password`, and `token` keys before emitting structured logs.

## 2. Production Hardening Notes / Open Recommendations

- **CORS Origin:** `_shared/cors.ts` currently sets `Access-Control-Allow-Origin: *` for mobile/web local development; restrict to your production web domain if deploying a web client.
- **Per-Isolate Minute Limiter:** The in-memory `minuteBuckets` map in `_shared/auth.ts` works per Edge Function isolate; for multi-region high-scale production, pair it with Redis/Upstash if strict global per-minute limits are needed (the DB daily quota is already globally atomic).
- **Email Confirmation & CAPTCHA:** `supabase/config.jsonc` has `enable_confirmations: false` for local dev/testing. Enable email confirmation and CAPTCHA in Supabase Production Dashboard before public launch.
