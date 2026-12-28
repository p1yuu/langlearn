[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile,

  [switch]$ConfirmLocalRestore,

  [string]$DatabaseUrl = 'postgresql://postgres:postgres@127.0.0.1:56422/postgres',

  [string]$DatabaseContainer = 'supabase_db_langlearn'
)

$ErrorActionPreference = 'Stop'

if (-not $ConfirmLocalRestore) {
  throw 'Restore is destructive. Re-run with -ConfirmLocalRestore after verifying the target is disposable local state.'
}

$resolvedBackupFile = [System.IO.Path]::GetFullPath($BackupFile)
if (-not (Test-Path -LiteralPath $resolvedBackupFile -PathType Leaf)) {
  throw "Backup file does not exist: $resolvedBackupFile"
}

$databaseUri = [System.Uri]$DatabaseUrl
if ($databaseUri.Host -notin @('127.0.0.1', 'localhost') -or $databaseUri.Port -ne 56422) {
  throw 'Refusing restore: this script only permits the configured local Supabase database at 127.0.0.1:56422.'
}

if (Get-Command psql -ErrorAction SilentlyContinue) {
  psql $DatabaseUrl --single-transaction --file $resolvedBackupFile
  if ($LASTEXITCODE -ne 0) { throw "PostgreSQL restore failed with exit code $LASTEXITCODE." }
} else {
  if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw 'Neither host psql nor Docker is available for local restore.' }
  $containerExists = docker ps --format '{{.Names}}' | Where-Object { $_ -eq $DatabaseContainer }
  if (-not $containerExists) { throw "Local database container is not running: $DatabaseContainer" }
  $containerFile = '/tmp/langlearn-restore.sql'
  docker cp $resolvedBackupFile "${DatabaseContainer}:$containerFile"
  if ($LASTEXITCODE -ne 0) { throw 'Could not copy backup into local database container.' }
  docker exec $DatabaseContainer psql -U postgres -d postgres --single-transaction --file $containerFile
  if ($LASTEXITCODE -ne 0) { throw "Container PostgreSQL restore failed with exit code $LASTEXITCODE." }
}

Write-Output "Restored local LangLearn database from: $resolvedBackupFile"
