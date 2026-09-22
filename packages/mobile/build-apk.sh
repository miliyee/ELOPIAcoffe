#!/bin/bash

echo "🚀 Building Restaurant Management APK..."
echo ""

# Step 1: Clean
echo "📦 Cleaning build artifacts..."
rm -rf node_modules
rm -rf .expo
rm -rf dist
rm -rf build
rm -f package-lock.json

# Step 2: Install minimal dependencies
echo "📥 Installing dependencies..."
npm install --omit=dev --legacy-peer-deps

# Step 3: Setup Expo
echo "🔐 Setting up Expo build..."
eas login

# Step 4: Initialize project if needed
if [ ! -f "eas.json" ]; then
  eas init --id restaurant-manager
fi

# Step 5: Build APK
echo "🔨 Building APK (this may take 20-30 minutes)..."
eas build --platform android --local

echo ""
echo "✅ APK Build Complete!"
echo "📁 APK file location will be displayed above"
echo ""
echo "Next steps:"
echo "1. Download the APK file"
echo "2. Transfer to your Android phone"
echo "3. Enable 'Unknown Sources' in Settings > Security"
echo "4. Tap the APK file to install"
echo ""
