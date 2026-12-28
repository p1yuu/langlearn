[CmdletBinding()]
param(
  [string]$OutputDirectory = '.local-backups'
)

$ErrorActionPreference = 'Stop'

$resolvedOutputDirectory = [System.IO.Path]::GetFullPath($OutputDirectory)
New-Item -ItemType Directory -Force -Path $resolvedOutputDirectory | Out-Null

$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$outputFile = Join-Path $resolvedOutputDirectory "langlearn-$timestamp.sql"

npx supabase db dump --local --file $outputFile
if ($LASTEXITCODE -ne 0) {
  throw "Supabase local database dump failed with exit code $LASTEXITCODE."
}

Write-Output "Created local LangLearn database backup: $outputFile"
