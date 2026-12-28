$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$runtime = Join-Path $root '.runtime'
New-Item -ItemType Directory -Force $runtime | Out-Null

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js is required.' }
if (-not (Get-Command npx -ErrorAction SilentlyContinue)) { throw 'npm/npx is required.' }
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw 'Docker Desktop is required for the local demo.' }

Push-Location $root
try {
  Write-Host 'Starting isolated local Supabase services...' -ForegroundColor Cyan
  $supabaseStartOutput = & npx supabase start 2>&1
  $supabaseStartExitCode = $LASTEXITCODE
  $supabaseStartOutput |
    Where-Object { $_ -notmatch 'SERVICE_ROLE_KEY|ANON_KEY|SECRET_KEY|JWT_SECRET|PUBLISHABLE_KEY|S3_PROTOCOL_ACCESS_KEY|PASSWORD|TOKEN' } |
    Out-Host
  if ($supabaseStartExitCode -ne 0) {
    throw 'Supabase failed to start. Run npx supabase status for diagnostics.'
  }
  & npx supabase migration up | Out-Host
  if ($LASTEXITCODE -ne 0) {
    throw 'Supabase migrations failed. Run npx supabase migration list for diagnostics.'
  }

  $functionsReady = $false
  try {
    $probe = Invoke-WebRequest -Uri 'http://127.0.0.1:56421/functions/v1/ai-tutor' -Method Get -UseBasicParsing -TimeoutSec 5
    $functionsReady = $true
  } catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    $functionsReady = $statusCode -in @(401, 405)
  }
  if (-not $functionsReady) {
    Write-Host 'Starting local Edge Functions...' -ForegroundColor Cyan
    Start-Process powershell -ArgumentList '-NoProfile','-Command','npx supabase functions serve --no-verify-jwt' -WorkingDirectory $root -RedirectStandardOutput (Join-Path $runtime 'functions-demo.out.log') -RedirectStandardError (Join-Path $runtime 'functions-demo.err.log') | Out-Null
    Start-Sleep -Seconds 8
  }

  $webPort = Test-NetConnection 127.0.0.1 -Port 8082 -InformationLevel Quiet
  if (-not $webPort) {
    Write-Host 'Starting LangLearn web application...' -ForegroundColor Cyan
    Start-Process powershell -ArgumentList '-NoProfile','-Command','npm --workspace=apps/mobile run web -- --port 8082' -WorkingDirectory $root -RedirectStandardOutput (Join-Path $runtime 'expo-demo.out.log') -RedirectStandardError (Join-Path $runtime 'expo-demo.err.log') | Out-Null
    $webReady = $false
    for ($attempt = 1; $attempt -le 30; $attempt++) {
      Start-Sleep -Seconds 2
      if (Test-NetConnection 127.0.0.1 -Port 8082 -InformationLevel Quiet) {
        $webReady = $true
        break
      }
    }
  }

  if (-not (Test-NetConnection 127.0.0.1 -Port 8082 -InformationLevel Quiet)) {
    throw 'LangLearn did not open port 8082. See .runtime/expo-demo.err.log.'
  }
  Write-Host ''
  Write-Host 'LangLearn investor demo is ready:' -ForegroundColor Green
  Write-Host '  http://localhost:8082'
  Write-Host '  Local data is isolated in the langlearn Supabase project.'
} finally { Pop-Location }
