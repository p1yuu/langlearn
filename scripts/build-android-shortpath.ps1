$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$stamp = Get-Date -Format 'yyyyMMddHHmmss'
$buildRoot = @('C:\i', 'C:\a', 'C:\b', 'C:\c', 'C:\m', 'C:\n', 'C:\o', 'C:\t', 'C:\u', 'C:\w', 'C:\y', 'C:\z') | Where-Object { -not (Test-Path -LiteralPath $_) } | Select-Object -First 1
$dependencyRoot = @('C:\r', 'C:\d', 'C:\e', 'C:\f', 'C:\j', 'C:\k', 'C:\l', 'C:\p') | Where-Object { -not (Test-Path -LiteralPath $_) } | Select-Object -First 1
$buildRoot = if ($buildRoot) { $buildRoot } else { "C:\ll$stamp" }
$dependencyRoot = if ($dependencyRoot) { $dependencyRoot } else { "C:\ld$stamp" }
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { 'C:\Users\ahmet\AppData\Local\Android\Sdk' }

if (-not (Test-Path -LiteralPath (Join-Path $sdk 'platform-tools\adb.exe'))) {
  throw "Android SDK not found at $sdk"
}
New-Item -ItemType Directory -Path $buildRoot, $dependencyRoot -Force | Out-Null
& robocopy $root $buildRoot /E /XD node_modules .git android artifacts .runtime .local-backups-cycle001 .local-backups-cycle001-final .local-backups-cycle002-source /XF '*.mp4' '*.zip' | Out-Host
if ($LASTEXITCODE -gt 7) { throw "Repository copy failed with robocopy code $LASTEXITCODE" }

Push-Location $buildRoot
try {
  $env:ANDROID_HOME = $sdk
  $env:ANDROID_SDK_ROOT = $sdk
  & npm ci --ignore-scripts
  if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }

  # React Native codegen embeds absolute source paths in Ninja object folders.
  # Keep the package contents intact but expose the long native dependencies via
  # short junction targets so Windows stays below MAX_PATH.
  $shortPackages = @{
    'react-native-gesture-handler' = 'gh'
    'react-native-safe-area-context' = 'sa'
    'react-native-screens' = 'sc'
    'react-native-svg' = 'sv'
  }
  foreach ($package in $shortPackages.Keys) {
    $packagePath = Join-Path $buildRoot "node_modules\$package"
    $target = Join-Path $dependencyRoot $shortPackages[$package]
    Move-Item -LiteralPath $packagePath -Destination $target
    New-Item -ItemType Junction -Path $packagePath -Target $target | Out-Null
  }

  Push-Location (Join-Path $buildRoot 'apps\mobile')
  try {
    & npx expo prebuild --no-install
    if ($LASTEXITCODE -ne 0) { throw 'Expo prebuild failed' }
    Push-Location android
    try {
      & .\gradlew.bat app:assembleDebug -x lint -x test --configure-on-demand --build-cache -PreactNativeArchitectures=x86_64
      if ($LASTEXITCODE -ne 0) { throw 'Android assembleDebug failed' }
      $apk = Join-Path $buildRoot 'apps\mobile\android\app\build\outputs\apk\debug\app-debug.apk'
      $destination = Join-Path $root 'artifacts\langlearn-android-debug.apk'
      New-Item -ItemType Directory -Path (Split-Path $destination) -Force | Out-Null
      Copy-Item -LiteralPath $apk -Destination $destination -Force
      Write-Host "APK created: $destination" -ForegroundColor Green
    } finally { Pop-Location }
  } finally { Pop-Location }
} finally { Pop-Location }
