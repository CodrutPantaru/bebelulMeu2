@echo off
REM Build script for Bebelul Meu Android App - Windows Batch
REM Sets JAVA_HOME and runs Gradle

setlocal enabledelayedexpansion

REM Check if we're in android folder
if not exist "build.gradle" (
    echo Error: Run this script from android/ folder
    exit /b 1
)

REM Set JAVA_HOME to Android Studio's JRE
set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"

REM Verify Java is found
java -version >nul 2>&1
if errorlevel 1 (
    echo Error: Java not found at %JAVA_HOME%
    echo Please install Android Studio with embedded JDK
    exit /b 1
)

echo [*] Using Java from: %JAVA_HOME%
echo [*] Java version:
java -version

echo.
echo [*] Building Android app...
echo.

REM Run gradle
call gradlew.bat %*

if errorlevel 1 (
    echo.
    echo [-] Build failed!
    exit /b 1
)

echo.
echo [OK] Build complete!
endlocal
