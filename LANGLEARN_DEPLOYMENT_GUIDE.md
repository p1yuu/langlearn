# LangLearn V1 — Deployment Guide

## 1. Supabase Production Setup

1. Create a Supabase project at https://supabase.com and link it:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   ```
2. Push migrations and seed data:

For a disposable local acceptance run, use `npm run release:local`. It is fail-closed to localhost, runs reset → curriculum sync → validation → V1.2 verification, and avoids undocumented manual content steps.

For local recovery, generate a dump with `scripts/backup-local-db.ps1`, then use `scripts/restore-disposable-local.ps1 -BackupFile <path> -ConfirmLocalRestore`. The latter creates a separate `langlearn_restore_*` database inside the local Supabase Postgres container, bootstraps required Supabase platform schemas, restores the dump with `ON_ERROR_STOP`, reports table/constraint counts, and removes the disposable database unless `-KeepDatabase` is specified. This is local evidence only; hosted recovery still requires an operator-approved target and credentials.
   ```bash
   npx supabase db push
   ```
3. Set Edge Function secrets (server-side only):
   ```bash
   npx supabase secrets set AI_PROVIDER=openai AI_MODEL=gpt-4o-mini OPENAI_API_KEY=<your-key>
   npx supabase secrets set CORS_ALLOWED_ORIGIN=https://app.example.com
   ```
   *(Or use `AI_PROVIDER=anthropic` with `ANTHROPIC_API_KEY`, or `AI_PROVIDER=gemini` with `GEMINI_API_KEY`.)*
4. Deploy all Edge Functions:
   ```bash
   npx supabase functions deploy placement-assess --no-verify-jwt
   npx supabase functions deploy curriculum-generate --no-verify-jwt
   npx supabase functions deploy lesson-generate --no-verify-jwt
   npx supabase functions deploy answer-evaluate --no-verify-jwt
   npx supabase functions deploy ai-tutor --no-verify-jwt
   npx supabase functions deploy account-usage --no-verify-jwt
   npx supabase functions deploy vocabulary-review --no-verify-jwt
   npx supabase functions deploy writing-evaluate --no-verify-jwt
   npx supabase functions deploy speaking-evaluate --no-verify-jwt
   npx supabase functions deploy recommendations-sync --no-verify-jwt
   ```
   *(All functions enforce strict JWT verification inside `requireAuth(req)` via `supabase.auth.getUser()`.)*
   `CORS_ALLOWED_ORIGIN` must be set to the exact hosted web origin. Keep the wildcard value only for local development; native mobile requests are not constrained by browser CORS.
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

## 3. Operations, Backup & Recovery

### Local database backup

With the local Supabase stack running, create a logical backup outside the repository:

```bash
mkdir -p .local-backups
npx supabase db dump --local --file .local-backups/langlearn-$(date +%Y%m%d-%H%M%S).sql
```

On Windows PowerShell, use the guarded helper:

```powershell
.\scripts\backup-local-db.ps1
```

The `.local-backups/` directory is intentionally ignored by Git. Never commit service-role keys or hosted database dumps containing user data.

### Local recovery drill

Use a disposable local database, then restore the dump with the PostgreSQL client supplied by the local stack:

```bash
psql "postgresql://postgres:postgres@127.0.0.1:56422/postgres" \
  --single-transaction --file .local-backups/<backup-file>.sql
npm run test:db
```

On Windows PowerShell, the restore helper refuses hosted targets and requires an explicit local confirmation:

```powershell
.\scripts\restore-local-db.ps1 -BackupFile .local-backups\<backup-file>.sql -ConfirmLocalRestore
npm run test:db
```

Do not run the restore command against a hosted or production database. Hosted recovery must use the provider's point-in-time restore or an approved backup snapshot, followed by `npm run test:db` against staging.

### Monitoring and incident response

- Edge Functions emit structured JSON logs through `supabase/functions/_shared/logger.ts`; secrets and tokens are redacted before output.
- Monitor function error rates, 4xx/5xx responses, latency, quota exhaustion, Auth failures, and database disk/connection health in the Supabase Dashboard.
- On a suspected incident: disable the affected function or AI provider, preserve logs and request timestamps, rotate exposed credentials, restore to disposable staging if needed, run the database/RLS and function suites, and record the outcome before re-enabling traffic.
- Production deployment, hosted backups, alert thresholds, and incident sign-off remain human-only release gates.
