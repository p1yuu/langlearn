# LangLearn V1 — Deployment Guide

## 1. Supabase Production Setup

1. Create a Supabase project at https://supabase.com and link it:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   ```
2. Push migrations and seed data:
   ```bash
   npx supabase db push
   ```
3. Set Edge Function secrets (server-side only):
   ```bash
   npx supabase secrets set AI_PROVIDER=openai AI_MODEL=gpt-4o-mini OPENAI_API_KEY=<your-key>
   ```
   *(Or use `AI_PROVIDER=anthropic` with `ANTHROPIC_API_KEY`, or `AI_PROVIDER=gemini` with `GEMINI_API_KEY`.)*
4. Deploy all 6 Edge Functions:
   ```bash
   npx supabase functions deploy placement-assess --no-verify-jwt
   npx supabase functions deploy curriculum-generate --no-verify-jwt
   npx supabase functions deploy lesson-generate --no-verify-jwt
   npx supabase functions deploy answer-evaluate --no-verify-jwt
   npx supabase functions deploy ai-tutor --no-verify-jwt
   npx supabase functions deploy account-usage --no-verify-jwt
   ```
   *(All functions enforce strict JWT verification inside `requireAuth(req)` via `supabase.auth.getUser()`.)*
5. In Supabase Dashboard → Authentication → Providers: enable Email confirmation and password reset redirect URLs (`langlearn://`).

## 2. Mobile App Production Build (EAS)

1. Configure `apps/mobile/.env` with production `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
2. Build iOS/Android binaries using `apps/mobile/eas.json`:
   ```bash
   cd apps/mobile
   npx eas build --platform all --profile production
   ```
3. Submit to App Store Connect / Google Play Console:
   ```bash
   npx eas submit --platform all --profile production
   ```
