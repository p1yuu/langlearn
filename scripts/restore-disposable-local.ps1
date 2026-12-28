[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$BackupFile,
  [string]$DataFile,
  [switch]$ConfirmLocalRestore,
  [string]$DatabaseContainer = 'supabase_db_langlearn',
  [string]$DatabaseName = 'langlearn_restore_cycle001',
  [switch]$KeepDatabase
)

$ErrorActionPreference = 'Stop'
if (-not $ConfirmLocalRestore) { throw 'Disposable restore is destructive. Re-run with -ConfirmLocalRestore.' }
$resolvedBackupFile = [System.IO.Path]::GetFullPath($BackupFile)
if (-not (Test-Path -LiteralPath $resolvedBackupFile -PathType Leaf)) { throw "Backup file does not exist: $resolvedBackupFile" }
$resolvedDataFile = $null
if ($DataFile) {
  $resolvedDataFile = [System.IO.Path]::GetFullPath($DataFile)
  if (-not (Test-Path -LiteralPath $resolvedDataFile -PathType Leaf)) { throw "Data file does not exist: $resolvedDataFile" }
}
if ($DatabaseName -notmatch '^langlearn_restore_[a-z0-9_]+$') { throw 'DatabaseName must be a disposable langlearn_restore_* name.' }
if (-not (docker ps --format '{{.Names}}' | Where-Object { $_ -eq $DatabaseContainer })) { throw "Local database container is not running: $DatabaseContainer" }

docker exec $DatabaseContainer dropdb -U postgres --if-exists $DatabaseName | Out-Null
docker exec $DatabaseContainer createdb -U postgres $DatabaseName | Out-Null
$bootstrapSql = @'
CREATE SCHEMA extensions; CREATE SCHEMA vault; CREATE SCHEMA auth; CREATE SCHEMA storage;
CREATE SCHEMA realtime; CREATE SCHEMA graphql; CREATE SCHEMA graphql_public;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE TABLE auth.users(id uuid primary key, email text);
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS 'select nullif(current_setting(''request.jwt.claim.sub'', true), '''')::uuid';
CREATE PUBLICATION supabase_realtime FOR ALL TABLES;
'@
$bootstrapSql | docker exec -i $DatabaseContainer psql -U postgres -d $DatabaseName -v ON_ERROR_STOP=1 | Out-Null
docker cp $resolvedBackupFile "${DatabaseContainer}:/tmp/langlearn-restore.sql" | Out-Null
docker exec $DatabaseContainer psql -U postgres -d $DatabaseName -v ON_ERROR_STOP=1 -f /tmp/langlearn-restore.sql | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Disposable PostgreSQL restore failed.' }
if ($resolvedDataFile) {
  docker cp $resolvedDataFile "${DatabaseContainer}:/tmp/langlearn-restore-data.sql" | Out-Null
  docker exec $DatabaseContainer psql -U postgres -d $DatabaseName -v ON_ERROR_STOP=1 -f /tmp/langlearn-restore-data.sql | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Disposable PostgreSQL data restore failed.' }
}
$verificationSql = @'
BEGIN;
INSERT INTO auth.users(id, email) VALUES ('00000000-0000-0000-0000-000000000001', 'restore-smoke@langlearn.local');
INSERT INTO public.languages(id, code, name, native_name, is_interface_supported, content_status)
VALUES ('00000000-0000-0000-0000-000000000010', 'en', 'English', 'English', TRUE, 'full')
ON CONFLICT (code) DO NOTHING;
INSERT INTO public.language_levels(code, rank, title, description)
VALUES ('A1', 1, 'Beginner', 'Restore smoke level')
ON CONFLICT (code) DO NOTHING;
INSERT INTO public.profiles(id, display_name, interface_language_code)
VALUES ('00000000-0000-0000-0000-000000000001', 'Restore Smoke', 'en')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.learning_streaks(user_id) VALUES ('00000000-0000-0000-0000-000000000001') ON CONFLICT (user_id) DO NOTHING;
INSERT INTO public.subscriptions(user_id, plan_tier, status) VALUES ('00000000-0000-0000-0000-000000000001', 'pro', 'active') ON CONFLICT (user_id) DO NOTHING;
INSERT INTO public.usage_limits(user_id) VALUES ('00000000-0000-0000-0000-000000000001') ON CONFLICT (user_id) DO NOTHING;
INSERT INTO public.learning_paths(user_id, language_id, target_level_code, title)
SELECT '00000000-0000-0000-0000-000000000001', id, 'A1', 'Restore Smoke Path' FROM public.languages WHERE code = 'en' LIMIT 1;
INSERT INTO public.learning_modules(path_id, user_id, level_code, title, objective)
SELECT id, '00000000-0000-0000-0000-000000000001', 'A1', 'Restore Smoke Module', 'Verify restored lesson relationship'
FROM public.learning_paths WHERE user_id='00000000-0000-0000-0000-000000000001' LIMIT 1;
INSERT INTO public.lessons(module_id, user_id, language_id, level_code, title, objective)
SELECT id, '00000000-0000-0000-0000-000000000001', (SELECT id FROM public.languages WHERE code = 'en' LIMIT 1), 'A1', 'Restore Smoke Lesson', 'Verify restored progress relationship'
FROM public.learning_modules WHERE user_id='00000000-0000-0000-0000-000000000001' LIMIT 1;
INSERT INTO public.user_lesson_progress(user_id, lesson_id, status, score)
SELECT '00000000-0000-0000-0000-000000000001', id, 'in_progress', 72 FROM public.lessons WHERE user_id='00000000-0000-0000-0000-000000000001' LIMIT 1;
INSERT INTO public.ai_conversations(user_id, language_id, title)
SELECT '00000000-0000-0000-0000-000000000001', id, 'Restore Smoke Tutor' FROM public.languages WHERE code = 'en' LIMIT 1;
INSERT INTO public.ai_messages(conversation_id, user_id, role, content, provider, model)
SELECT c.id, c.user_id, 'assistant', 'restore smoke response', 'mock', 'restore-smoke'
FROM public.ai_conversations c WHERE c.user_id = '00000000-0000-0000-0000-000000000001' LIMIT 1;
INSERT INTO public.ai_rate_limit_windows(user_id, endpoint, window_started_at, request_count)
VALUES ('00000000-0000-0000-0000-000000000001', 'restore-smoke', NOW(), 1);
DO $$ BEGIN
  IF (SELECT count(*) FROM public.profiles WHERE id='00000000-0000-0000-0000-000000000001') <> 1
     OR (SELECT count(*) FROM public.subscriptions WHERE user_id='00000000-0000-0000-0000-000000000001') <> 1
     OR (SELECT count(*) FROM public.user_lesson_progress WHERE user_id='00000000-0000-0000-0000-000000000001') <> 1
     OR (SELECT count(*) FROM public.ai_conversations WHERE user_id='00000000-0000-0000-0000-000000000001') <> 1
     OR (SELECT count(*) FROM public.ai_messages WHERE user_id='00000000-0000-0000-0000-000000000001') <> 1
     OR (SELECT count(*) FROM public.ai_rate_limit_windows WHERE user_id='00000000-0000-0000-0000-000000000001') <> 1 THEN
    RAISE EXCEPTION 'restore application smoke verification failed';
  END IF;
END $$;
ROLLBACK;
'@
$verificationSql | docker exec -i $DatabaseContainer psql -U postgres -d $DatabaseName -v ON_ERROR_STOP=1 | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Disposable restore application smoke verification failed.' }
$tables = docker exec $DatabaseContainer psql -U postgres -d $DatabaseName -Atc "select count(*) from information_schema.tables where table_schema='public';"
$constraints = docker exec $DatabaseContainer psql -U postgres -d $DatabaseName -Atc "select count(*) from pg_constraint c join pg_namespace n on n.oid=c.connamespace where n.nspname='public';"
Write-Output "Restored disposable LangLearn database: $DatabaseName; public tables=$tables; public constraints=$constraints; application smoke=passed (synthetic transaction rolled back)"
if (-not $KeepDatabase) { docker exec $DatabaseContainer dropdb -U postgres $DatabaseName | Out-Null; Write-Output 'Disposable restore database removed after verification.' }
