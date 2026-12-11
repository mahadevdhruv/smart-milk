# Build a standalone Android APK for Smart Milk and optionally install it on a connected device.
# Usage:
#   powershell -ExecutionPolicy Bypass -File .\build-android.ps1
#   powershell -ExecutionPolicy Bypass -File .\build-android.ps1 -Install
#   powershell -ExecutionPolicy Bypass -File .\build-android.ps1 -Clean -Install
#
# Notes:
# - Uses a local Node 20 LTS (..\_tools\node-v20.20.2-win-x64) when present, because
#   Node 22+ can crash Metro's worker serialization ("Data cannot be cloned, out of memory").
# - Release APK is signed with the generated debug keystore, so it installs on any phone
#   but is NOT Play Store ready.
param(
  [switch]$Install,
  [switch]$Clean,
  [int]$Attempts = 4,
  # One ABI keeps native compiles (sqlite3.c) inside this machine's memory budget.
  # Use "-Abi 'arm64-v8a,armeabi-v7a'" for very old 32-bit phones (slower build).
  [string]$Abi = 'arm64-v8a'
)
$env:SMARTMILK_ABI = $Abi

$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $here

# --- Toolchain ---
$jdk = 'C:\Users\User\.jdk\jdk-17.0.20.1+1'
$sdk = 'C:\Users\User\AppData\Local\Android\Sdk'
$adb = Join-Path $sdk 'platform-tools\adb.exe'

$node20 = Join-Path (Split-Path $here -Parent) '_tools\node-v20.20.2-win-x64'
if (Test-Path (Join-Path $node20 'node.exe')) {
  $env:Path = "$node20;$env:Path"
  Write-Host "Using Node 20 from $node20" -ForegroundColor DarkGray
}

if (Test-Path $jdk) { $env:JAVA_HOME = $jdk }
if (Test-Path $sdk) {
  $env:ANDROID_HOME = $sdk
  $env:ANDROID_SDK_ROOT = $sdk
  $env:Path = "$env:JAVA_HOME\bin;$sdk\platform-tools;$sdk\cmdline-tools\latest\bin;$env:Path"
}
$env:NODE_OPTIONS = '--max-old-space-size=4096'

Write-Host "Node: $(& node -v)" -ForegroundColor DarkGray

# --- JS dependencies ---
if ($Clean -or -not (Test-Path 'node_modules\expo\package.json')) {
  Write-Host "==> Installing JS dependencies (npm ci)" -ForegroundColor Cyan
  & npm ci --prefer-offline --no-audit --no-fund
} else {
  Write-Host "node_modules present, skipping install (use -Clean to force reinstall)"
}

# --- Native project ---
Write-Host "==> Generating native Android project (expo prebuild)" -ForegroundColor Cyan
if (-not (Test-Path 'android')) {
  & npx expo prebuild --platform android --no-install
} else {
  Write-Host "android/ already exists, skipping prebuild"
}

# --- Pin build settings that prebuild can overwrite ---
$gradleProps = Join-Path $here 'android\gradle.properties'
$required = @{
  'android.kotlinVersion'          = '1.9.24'      # must match RN 0.76's Kotlin plugin
  'expo.sqlite.customBuildFlags'   = '-O1 -g0'     # avoids clang OOM on sqlite3.c
  'org.gradle.internal.repository.max.retries' = '10'
}
$content = if (Test-Path $gradleProps) { Get-Content $gradleProps -Raw } else { '' }
$added = $false
foreach ($k in $required.Keys) {
  if ($content -notmatch [regex]::Escape("$k=")) {
    $content += "`n$k=$($required[$k])"
    $added = $true
  }
}
if ($added) { Set-Content -Path $gradleProps -Value $content -Encoding ASCII }

# --- Build (retry to survive flaky downloads) ---
$apk = Join-Path $here 'android\app\build\outputs\apk\release\app-release.apk'
$ok = $false
Push-Location android
try {
  for ($i = 1; $i -le $Attempts; $i++) {
    Write-Host "==> Building release APK (attempt $i/$Attempts)" -ForegroundColor Cyan
    & .\gradlew.bat assembleRelease "-PreactNativeArchitectures=$Abi" --no-daemon --max-workers=2
    if ($LASTEXITCODE -eq 0) { $ok = $true; break }
    Write-Host "Build attempt $i failed; retrying in 15s" -ForegroundColor Yellow
    Start-Sleep -Seconds 15
  }
} finally {
  Pop-Location
}

if (-not $ok -or -not (Test-Path $apk)) { throw "APK not found. Build failed after $Attempts attempts." }

$outDir = Join-Path $here 'dist'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$outApk = Join-Path $outDir 'smart-milk.apk'
Copy-Item $apk $outApk -Force
Write-Host "APK ready: $outApk" -ForegroundColor Green

if ($Install) {
  if (Test-Path $adb) {
    Write-Host "==> Installing on connected device" -ForegroundColor Cyan
    & $adb install -r $outApk
    if ($LASTEXITCODE -eq 0) {
      & $adb shell monkey -p com.smartmilk.app -c android.intent.category.LAUNCHER 1 | Out-Null
      Write-Host "Launched com.smartmilk.app" -ForegroundColor Green
    }
  } else {
    Write-Host "adb not found; APK not installed." -ForegroundColor Yellow
  }
}
