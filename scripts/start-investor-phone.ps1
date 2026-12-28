$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js is required.' }
if (-not (Get-Command npx -ErrorAction SilentlyContinue)) { throw 'npm/npx is required.' }
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw 'Docker Desktop is required for the local phone demo.' }

$network = Get-NetIPConfiguration |
  Where-Object { $_.IPv4DefaultGateway -and $_.IPv4Address -and $_.IPv4Address.IPAddress -notlike '169.254.*' } |
  Select-Object -First 1
if (-not $network) { throw 'No active Wi-Fi/LAN address was found.' }
$phoneIp = $network.IPv4Address.IPAddress

Push-Location $root
try {
  Write-Host "Using phone-accessible host: $phoneIp" -ForegroundColor Cyan
  $env:EXPO_PUBLIC_SUPABASE_URL = "http://$phoneIp`:56421"

  $supabaseOutput = & npx supabase start 2>&1
  if ($LASTEXITCODE -ne 0) { throw 'Supabase failed to start. Run npx supabase status for diagnostics.' }
  & npx supabase migration up *> $null
  if ($LASTEXITCODE -ne 0) { throw 'Supabase migrations failed.' }

  Write-Host 'Starting Expo Go / native LAN server on port 8083...' -ForegroundColor Cyan
  Write-Host 'Keep the phone on the same Wi-Fi and scan the QR code with Expo Go.' -ForegroundColor Yellow
  & npm --workspace=apps/mobile run start -- --lan --port 8083
} finally { Pop-Location }
