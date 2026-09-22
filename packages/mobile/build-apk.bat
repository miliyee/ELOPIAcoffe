@echo off
setlocal enabledelayedexpansion

echo 🚀 Building Restaurant Management APK...
echo.

REM Step 1: Clean
echo 📦 Cleaning build artifacts...
if exist node_modules (
    rmdir /s /q node_modules
)
if exist .expo (
    rmdir /s /q .expo
)
if exist dist (
    rmdir /s /q dist
)
if exist build (
    rmdir /s /q build
)
del /f /q package-lock.json 2>nul

REM Step 2: Install minimal dependencies
echo 📥 Installing dependencies...
call npm install --omit=dev --legacy-peer-deps

if errorlevel 1 (
    echo ❌ npm install failed
    exit /b 1
)

REM Step 3: Check for Expo CLI
echo 🔐 Checking Expo CLI...
call npm list -g expo-cli >nul 2>&1
if errorlevel 1 (
    echo 📥 Installing Expo CLI globally...
    call npm install -g expo-cli
)

REM Step 4: Initialize project if needed
if not exist "eas.json" (
    echo ⚙️  Initializing Expo project...
    call eas init --id restaurant-manager
)

REM Step 5: Build APK
echo 🔨 Building APK (this may take 20-30 minutes)...
call eas build --platform android --local

if errorlevel 1 (
    echo ❌ Build failed. Check errors above.
    exit /b 1
)

echo.
echo ✅ APK Build Complete!
echo 📁 APK file location displayed above
echo.
echo Next steps:
echo 1. Download the APK file
echo 2. Transfer to your Android phone
echo 3. Enable 'Unknown Sources' in Settings ^> Security
echo 4. Tap the APK file to install
echo.
pause
