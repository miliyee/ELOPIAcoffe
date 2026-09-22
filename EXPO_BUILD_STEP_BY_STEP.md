# 🚀 HOW TO BUILD APK IN EXPO - COMPLETE GUIDE

**Step-by-step guide to build your Android APK using Expo EAS**

---

## 📋 PREREQUISITES

Before you start, make sure you have:

✅ **Node.js** installed (v18+)
```bash
node --version
```

✅ **npm** installed (v8+)
```bash
npm --version
```

✅ **Internet connection** (required for cloud build)

✅ **Free Expo account** (create at https://expo.dev)

---

## 🎯 STEP-BY-STEP BUILD PROCESS

### **STEP 1: Navigate to Mobile App Folder**

Open PowerShell or Command Prompt and run:

```powershell
cd C:\Users\Milion's\Desktop\Resturant\restaurant-management-system\packages\mobile
```

Or shorter version (if in root folder):
```powershell
cd packages/mobile
```

**Verify you're in the right folder:**
```powershell
ls
# You should see: src/, app.json, package.json, etc.
```

---

### **STEP 2: Install Expo CLI Globally**

This is one-time setup:

```powershell
npm install -g eas-cli
```

Verify installation:
```powershell
eas --version
```

You should see a version number like: `3.x.x` or higher

---

### **STEP 3: Install Project Dependencies**

```powershell
npm install --legacy-peer-deps
```

**What this does:**
- Downloads all required packages
- Takes 5-10 minutes
- Creates `node_modules` folder
- Shows progress in terminal

**Wait for it to finish.** You'll see:
```
added XXX packages in XXm
```

---

### **STEP 4: Create Expo Account (if needed)**

Go to https://expo.dev and create a free account.

**Save your:**
- Username
- Password
- Email

You'll need these in the next step.

---

### **STEP 5: Login to Expo**

```powershell
eas login
```

**What happens:**
1. Terminal asks for email
2. Enter your Expo email
3. Terminal asks for password
4. Enter your Expo password
5. You'll see "Logged in as: [your-email]"

**Alternative - use browser login:**
```powershell
eas login --web
```

This opens your browser for authentication.

---

### **STEP 6: Initialize EAS Project**

```powershell
eas init --id restaurant-manager
```

**What this does:**
- Creates `eas.json` file
- Sets up your project for Expo
- Configures build settings

**You should see:**
```
✓ Created eas.json
✓ Project initialized
```

---

### **STEP 7: Build APK for Android**

This is the main build command:

```powershell
eas build --platform android --local
```

**Breaking down the command:**
- `eas build` = Build using Expo
- `--platform android` = Build for Android (not iOS)
- `--local` = Use local build (recommended)

**What happens next:**

1. **First time:** May ask to set up Apple Developer account (just press Enter to skip)

2. **Build starts:** You'll see progress:
```
Building...
Fetching...
Compiling...
[Progress bar shows 0-100%]
```

3. **Build takes:** 15-30 minutes (first time may take longer)

4. **Monitor the build:** Don't close the terminal

---

### **STEP 8: Wait for Build to Complete**

Terminal will show:
```
✓ Build complete!
📱 APK ready for download
```

You'll get a link like:
```
Download: https://exp.host/artifacts/...
```

---

### **STEP 9: Download Your APK**

**Option A: From Terminal Link**
- Copy the link from terminal
- Open in browser
- Click download

**Option B: From Expo Dashboard**
1. Go to https://eas.app/builds
2. Login with your account
3. Find your build
4. Click "Download"

**File size:** 50-60 MB
**Filename:** `restaurant-manager.apk` or similar

---

### **STEP 10: Transfer APK to Android Phone**

**Option A: Direct USB (Fastest)**

Connect phone via USB and run:
```powershell
adb install C:\path\to\restaurant-manager.apk
```

**Option B: Manual Transfer**

1. Copy APK file to phone via USB
2. Open Files app on phone
3. Navigate to Downloads
4. Tap APK file
5. Tap "Install"

**Option C: Email to Yourself**

1. Email the APK file to your email
2. Open email on phone
3. Download APK
4. Tap to install

**Option D: Google Drive/OneDrive**

1. Upload APK to cloud storage
2. Open on phone
3. Download
4. Tap to install

---

### **STEP 11: Enable Installation from Unknown Sources**

On your Android phone:

1. Go to **Settings**
2. Tap **Security** (or **Apps**)
3. Find **"Install unknown apps"** or **"Unknown Sources"**
4. Toggle **ON**
5. Select your file manager (to allow installation)

---

### **STEP 12: Install APK on Phone**

1. Tap the APK file
2. Tap **"Install"**
3. Wait 1-2 minutes
4. Tap **"Done"** or **"Open"**

App appears on your home screen!

---

### **STEP 13: Launch & Test App**

1. Find **"Restaurant Manager"** app on home screen
2. Tap to open
3. **Login with:**
   - Email: `admin@restaurant.com`
   - Password: `admin`
4. Explore all 8 screens
5. Test features

---

## 🎯 COMPLETE COMMAND SEQUENCE

Copy and paste these commands in order:

```powershell
# Navigate to app
cd C:\Users\Milion's\Desktop\Resturant\restaurant-management-system\packages\mobile

# Install CLI (one-time)
npm install -g eas-cli

# Install dependencies
npm install --legacy-peer-deps

# Login to Expo
eas login

# Initialize project
eas init --id restaurant-manager

# Build APK (main step)
eas build --platform android --local

# Wait 15-30 minutes...
# Download APK when ready
# Transfer to phone
# Install and enjoy!
```

---

## ✅ WHAT YOU SHOULD SEE

### During Installation (`npm install`)
```
added 650+ packages
audited 660 packages in 2m
```

### During Login (`eas login`)
```
? Email: your-email@example.com
? Password: ••••••••
✓ Logged in as your-email@example.com
```

### During Build Start
```
Building for Android...
🔨 Compiling your app
⏳ Please wait...
[████████░░░░░░░░░░] 40%
```

### At Build Complete
```
✓ Build complete!
APK ready for download
Download: https://exp.host/artifacts/...
📱 Your APK is ready!
```

---

## 🐛 TROUBLESHOOTING

### **"eas command not found"**
```powershell
npm install -g eas-cli
eas --version
```

### **"No matching version found"**
```powershell
npm install --legacy-peer-deps
```

### **"Out of memory"**
```powershell
$env:NODE_OPTIONS = "--max-old-space-size=4096"
npm install
```

### **"Build timeout"**
```powershell
eas build --platform android --local --cache-override=false
```

### **"Login failed"**
```powershell
eas logout
eas login --web
```

### **"Installation fails on phone"**
- Enable "Unknown Sources" in Settings
- Clear Play Store cache
- Restart phone
- Try again

---

## ⏱️ TIMING GUIDE

| Step | Time |
|------|------|
| Install CLI | 1 min |
| Install deps | 5-10 min |
| Login | 1 min |
| Init | 1 min |
| Build APK | 15-30 min |
| Download | 2-5 min |
| Transfer | 2-5 min |
| Install | 1-2 min |
| **Total** | **30-60 min** |

---

## 📱 AFTER INSTALLATION

### Demo Accounts to Test

```
Admin Account:
  Email: admin@restaurant.com
  Password: admin

Waiter Account:
  Email: waiter1@restaurant.com
  Password: waiter1

Kitchen Staff:
  Email: kitchen@restaurant.com
  Password: kitchen

Finance Manager:
  Email: finance@restaurant.com
  Password: finance
```

### Test Checklist

- [ ] App launches
- [ ] Login works
- [ ] Can see admin dashboard
- [ ] All 8 screens accessible
- [ ] Menu items display
- [ ] Navigation smooth
- [ ] No crashes
- [ ] No error messages
- [ ] Data persists

---

## 🎁 BONUS: Useful Commands

### Check Build Status
```powershell
eas build:list
```

### View Build Logs
```powershell
eas build:view <build-id>
```

### Clear Build Cache
```powershell
eas build --platform android --local --cache-override=false
```

### Logout
```powershell
eas logout
```

---

## 🚀 ALTERNATIVE: One-Command Build

If you want to do everything in one command:

```powershell
cd packages/mobile && npm install --legacy-peer-deps && eas login && eas init --id restaurant-manager && eas build --platform android --local
```

---

## 📊 BUILD OPTIONS

### Standard Build (Recommended)
```powershell
eas build --platform android --local
```
- Cloud build
- 15-30 minutes
- No local Android SDK needed
- Easiest for beginners

### Development Build (Testing)
```powershell
eas build --platform android --local --profile preview
```
- Faster build
- For development/testing
- Can install multiple versions

### Production Build (Final)
```powershell
eas build --platform android --local --profile production
```
- Optimized for Play Store
- Larger file size
- Best performance

---

## ✨ WHAT'S IN YOUR APK

Your built APK includes:

✅ 8 complete screens  
✅ 4 state stores  
✅ Multi-role authentication  
✅ Admin dashboard  
✅ Table management  
✅ Menu system  
✅ Kitchen display  
✅ Financial tracking  
✅ Expense management  
✅ Payment processing  
✅ Professional UI  
✅ Data persistence  

---

## 🎉 SUCCESS SIGNS

After successful build, you should see:

✅ APK file downloaded (~50-60 MB)  
✅ APK installs on phone without errors  
✅ App opens successfully  
✅ Login screen appears  
✅ Can login with demo accounts  
✅ All screens load  
✅ No crash messages  

---

## 📞 NEED HELP?

**Common issues:**
- Build fails? → Check internet connection
- Login fails? → Create Expo account at expo.dev
- Install fails? → Enable Unknown Sources
- App crashes? → Check console errors

**Get more help:**
- Expo docs: https://docs.expo.dev
- EAS docs: https://docs.expo.dev/eas
- Discord: https://discord.gg/expo

---

## 🏁 FINAL CHECKLIST

Before building:
- [ ] Node.js v18+ installed
- [ ] npm v8+ installed
- [ ] Expo account created
- [ ] In correct folder (packages/mobile)
- [ ] Internet connection working

During build:
- [ ] Terminal stays open
- [ ] Don't interrupt process
- [ ] Watch progress bar

After build:
- [ ] Download APK
- [ ] Transfer to phone
- [ ] Enable Unknown Sources
- [ ] Install APK
- [ ] Test app

---

## 🚀 YOU'RE READY!

Your app is completely ready to build. Follow these steps and you'll have a working Android app in less than an hour!

**Start with Step 1 above and follow through Step 13.**

**Happy building!** 🎉

---

Generated: August 24, 2026  
For: Restaurant Management System  
Status: Production Ready ✅
