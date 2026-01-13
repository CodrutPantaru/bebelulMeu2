#!/usr/bin/env pwsh
# Build script for Bebelul Meu Android App
# Usage: .\build-android.ps1 -Type debug
#        .\build-android.ps1 -Type release

param(
    [ValidateSet("debug", "release", "bundle")]
    [string]$Type = "debug",
    
    [switch]$InstallDevice,
    [switch]$Clean
)

$ErrorActionPreference = "Stop"

# Colors for output
$Colors = @{
    Info    = "Cyan"
    Success = "Green"
    Error   = "Red"
    Warning = "Yellow"
}

function Log {
    param(
        [string]$Message,
        [ValidateSet("Info", "Success", "Error", "Warning")]
        [string]$Level = "Info"
    )
    
    $color = $Colors[$Level]
    Write-Host $Message -ForegroundColor $color
}

# Check if we're in the right directory
if (-not (Test-Path ".\package.json")) {
    Log "Error: Run this script from project root (where package.json is)" "Error"
    exit 1
}

Log "[*] Bebelul Meu Android Build Script" "Info"
Log "======================================" "Info"

# Step 1: Build Angular
Log "[+] Building Angular application..." "Info"
npm run build
if ($LASTEXITCODE -ne 0) {
    Log "[-] Angular build failed!" "Error"
    exit 1
}
Log "[OK] Angular build complete" "Success"

# Step 2: Sync with Android
Log "[+] Syncing with Android..." "Info"
npx cap sync android
if ($LASTEXITCODE -ne 0) {
    Log "[-] Sync failed!" "Error"
    exit 1
}
Log "[OK] Sync complete" "Success"

# Step 3: Build APK/Bundle
Log "[+] Building Android app ($Type)..." "Info"

$buildCmd = switch ($Type) {
    "debug"   { "assembleDebug" }
    "release" { "assembleRelease" }
    "bundle"  { "bundleRelease" }
}

Push-Location .\android

if ($Clean) {
    Log "Cleaning build..." "Info"
    .\gradlew.bat clean
}

# Set JAVA_HOME if not already set
if (-not $env:JAVA_HOME) {
    $javaPath = "C:\Program Files\Android\Android Studio\jbr"
    if (Test-Path $javaPath) {
        $env:JAVA_HOME = $javaPath
        Log "[*] Set JAVA_HOME to: $javaPath" "Info"
    } else {
        Log "[-] Java not found. Install Android Studio with embedded JDK" "Error"
        Pop-Location
        exit 1
    }
}

.\gradlew.bat $buildCmd

if ($LASTEXITCODE -ne 0) {
    Log "[-] Build failed!" "Error"
    Pop-Location
    exit 1
}

Log "[OK] Android build complete" "Success"

# Show output location
$outputPath = if ($Type -eq "bundle") {
    "app/build/outputs/bundle/release/app-release.aab"
} else {
    "app/build/outputs/apk/$Type/app-$Type.apk"
}

if (Test-Path $outputPath) {
    $size = (Get-Item $outputPath).Length / 1MB
    Log "[*] APK Location: $outputPath" "Success"
    Log "    Size: $([math]::Round($size, 2)) MB" "Info"
}

# Step 4: Install on device (optional)
if ($InstallDevice) {
    Log "[+] Installing on device..." "Info"
    
    .\gradlew.bat installDebug
    
    if ($LASTEXITCODE -eq 0) {
        Log "[OK] App installed and launched!" "Success"
    } else {
        Log "[!] Installation failed. Make sure device is connected via USB with USB debugging enabled." "Warning"
    }
}

Pop-Location

Log "`n[DONE] Finished!" "Success"
Log "[*] Next steps:" "Info"
Log "    - Transfer APK to device or upload to Google Play Store" "Info"
Log "    - For testing: adb install -r $outputPath" "Info"
Log "`n[*] Thanks for using Bebelul Meu!" "Info"
