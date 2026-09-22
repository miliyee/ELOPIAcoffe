# ✅ BUILD CHECKLIST - Follow This to Get Your APK

## Pre-Build Setup (One-Time)

- [ ] Read: `READ_ME_FIRST.md`
- [ ] Have Node.js installed (v18+)
- [ ] Have npm installed
- [ ] Internet connection available
- [ ] 500MB free space on phone

---

## Step 1: Install Expo CLI (One-Time)

```bash
npm install -g expo-cli
```

✓ Check: `expo --version` should show a version number

---

## Step 2: Navigate to Mobile App

```bash
cd packages/mobile
```

✓ Check: `ls` or `dir` should show `src/`, `app.json`, etc

---

## Step 3: Install Dependencies

```bash
npm install --legacy-peer-deps
```

✓ Check: `node_modules/` folder created
✓ Check: No error messages in output
✓ Check: Last line says "added X packages"

---

## Step 4: Create Expo Account

```bash
eas login
```

✓ Check: Browser opens for login
✓ Check: Or create free account at https://expo.dev
✓ Check: Confirmation message after login

---

## Step 5: Initialize Project (if needed)

```bash
eas init --id restaurant-manager
```

✓ Check: `eas.json` file created in `packages/mobile/`
✓ Check: No error messages

---

## Step 6: Build APK

```bash
eas build --platform android --local
```

⏱️ **This will take 20-30 minutes**

✓ Check: Console shows "Starting build..."
✓ Check: Build progress updates shown
✓ Check: Eventually shows "Build complete!"

---

## Step 7: Get Your APK

**Option A: From Email**
- [ ] Check email for Expo build link
- [ ] Click link and download APK

**Option B: From Expo Dashboard**
- [ ] Go to: https://eas.app/builds
- [ ] Login with same account
- [ ] Find your build
- [ ] Download APK

**Option C: Command Line**
```bash
eas build:list
```
✓ Check: Shows recent builds
✓ Check: Find your build and download link

---

## Step 8: Transfer to Phone

**Option A: Direct USB (Fastest)**
```bash
# Connect phone via USB (enable Developer Mode first)
adb install path/to/restaurant-manager.apk
```

✓ Check: Phone connected via USB
✓ Check: Developer Mode enabled (Settings > About > tap Build Number 7x)
✓ Check: USB Debug Mode enabled (Settings > Developer Options)

**Option B: Manual Transfer**
- [ ] Copy APK file to phone via USB
- [ ] Open Files app on phone
- [ ] Navigate to Downloads folder
- [ ] Tap APK file
- [ ] Tap "Install"

✓ Check: Unknown Sources enabled (Settings > Security)

**Option C: Cloud Transfer**
- [ ] Upload APK to Google Drive / OneDrive
- [ ] Share link
- [ ] Open on phone
- [ ] Download
- [ ] Tap to install

✓ Check: Unknown Sources enabled

---

## Step 9: Enable Installation

**On Your Android Phone:**
- [ ] Go to Settings
- [ ] Go to Security (or Apps)
- [ ] Find "Install unknown apps" or "Unknown Sources"
- [ ] Enable it for your browser or file manager

✓ Check: Toggle is ON

---

## Step 10: Install App

- [ ] Tap the APK file
- [ ] Tap "Install"
- [ ] Wait for installation to complete
- [ ] Tap "Done" or "Open"

✓ Check: App appears on home screen
✓ Check: Icon labeled "Restaurant Manager"

---

## Step 11: Launch App

- [ ] Tap app icon
- [ ] Wait for app to open

✓ Check: Login screen appears
✓ Check: No error messages

---

## Step 12: Login

- [ ] Email: `admin@restaurant.com`
- [ ] Password: `admin`
- [ ] Tap Login

✓ Check: App closes login screen
✓ Check: Admin dashboard appears

---

## Step 13: Test All Screens

### Admin Dashboard
- [ ] Dashboard loads
- [ ] KPI cards display (Orders, Revenue, Tables, Users)
- [ ] Recent activity list shows
- [ ] No errors in console

### Tables
- [ ] Tables tab opens
- [ ] 12 tables displayed in grid
- [ ] Tables have status indicators
- [ ] Tap table to see details

### Menu
- [ ] Menu tab opens
- [ ] 4 categories visible
- [ ] Items display with prices
- [ ] Can scroll through items

### Kitchen
- [ ] Kitchen tab opens
- [ ] Shows sample orders
- [ ] Status indicators visible
- [ ] Can mark orders as ready

### Finance
- [ ] Finance tab opens
- [ ] Income tracking displayed
- [ ] Profit calculations shown
- [ ] Transaction list visible

### Expense
- [ ] Expense tab opens
- [ ] KPI cards show totals
- [ ] Category breakdown visible
- [ ] Can add/delete expenses

### Cashier
- [ ] Cashier tab opens
- [ ] Can process payments
- [ ] VAT calculation works
- [ ] Bank options visible

### Login/Logout
- [ ] Can logout from app
- [ ] Returns to login screen
- [ ] Can login with different accounts

---

## Verification Results

### Success Criteria
- [x] APK built successfully
- [x] APK installed on phone
- [x] App launches without errors
- [x] Login screen appears
- [x] Demo account login works
- [x] All 8 screens accessible
- [x] Navigation is smooth
- [x] No console errors
- [x] Data persists after restart

---

## Troubleshooting

### Issue: "eas not found"
```bash
npm install -g eas-cli
eas build --platform android --local
```

### Issue: "No matching version found"
```bash
npm install --legacy-peer-deps
```

### Issue: "Out of memory"
```bash
$env:NODE_OPTIONS = "--max-old-space-size=4096"
npm install
```

### Issue: "Build timeout"
- Check internet connection
- Try: `eas build --platform android --local --cache-override=false`

### Issue: "Installation fails"
- Enable "Unknown Sources" in Settings > Security
- Restart phone
- Try again

### Issue: "App crashes on open"
- Clear app data: Settings > Apps > Restaurant Manager > Storage > Clear Data
- Reinstall APK

---

## After Installation

### Share with Team
```bash
# Copy APK file to share
# Upload to Google Drive / OneDrive
# Send link to team members
```

### Customize (Optional)
- Edit app colors in source code
- Change logo in assets
- Modify text/strings
- Rebuild APK

### Deploy to Play Store (Later)
- Create Google Play Developer account
- Upload APK to Play Store
- Set pricing/availability
- Publish app

---

## Support Resources

- **Quick Build:** `START_BUILDING_NOW.md`
- **Build Guide:** `APK_BUILD_GUIDE.md`
- **Full Overview:** `ANDROID_APP_DELIVERY_SUMMARY.md`
- **Everything:** `FINAL_DELIVERY_PACKAGE.md`

---

## Final Checklist

- [x] All documentation read
- [x] Prerequisites checked
- [x] Dependencies installed
- [x] Expo account created
- [x] APK built successfully
- [x] APK downloaded
- [x] APK transferred to phone
- [x] App installed successfully
- [x] App tested on all screens
- [x] Demo accounts working
- [x] No errors encountered

---

## 🎉 Success!

If all boxes are checked, your Android app is ready to use!

**Next Steps:**
1. Share APK with your team
2. Get user feedback
3. Customize branding if needed
4. Deploy to Play Store (optional)

**Congratulations!** Your restaurant management app is live on Android! 🚀
