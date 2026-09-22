# 🧪 HOW TO TEST THE APP

**Complete testing guide for the Restaurant Manager app**

---

## 📱 Method 1: Test in Expo Go (Easiest - 5 Minutes)

### Prerequisites
1. Install Expo Go app on your phone (from Play Store or App Store)
2. Have Node.js installed on your computer

### Steps

**Step 1: Navigate to mobile app**
```bash
cd packages/mobile
```

**Step 2: Install dependencies (if not already done)**
```bash
npm install --legacy-peer-deps
```

**Step 3: Start Expo development server**
```bash
npm start
```

You'll see a QR code in the terminal.

**Step 4: Scan QR code with your phone**
- Open Expo Go app on phone
- Tap "Scan QR code"
- Point at the QR code
- App loads instantly!

**Step 5: Test the app**
- App appears in Expo Go
- See real-time changes as you edit code
- Perfect for testing!

---

## 📱 Method 2: Test in Android Emulator

### Prerequisites
1. Android Studio installed with emulator
2. Node.js installed

### Steps

**Step 1: Start Android emulator**
```bash
# List available emulators
emulator -list-avds

# Start emulator
emulator -avd <emulator_name>
```

**Step 2: Navigate to app**
```bash
cd packages/mobile
npm install --legacy-peer-deps
```

**Step 3: Run on Android**
```bash
npm run android
```

App will build and launch in emulator automatically!

---

## 📱 Method 3: Generate & Test APK on Real Phone

### Prerequisites
1. Android phone (6.0+)
2. USB cable
3. Developer Mode enabled on phone

### Steps

**Step 1: Build APK**
```bash
cd packages/mobile
npm install --legacy-peer-deps
npx eas login
npx eas init --id restaurant-manager
npx eas build --platform android --local
```

**Step 2: Download APK**
- Check email or eas.app/builds
- Download restaurant-manager.apk

**Step 3: Transfer to phone**
```bash
adb install path/to/restaurant-manager.apk
```

**Step 4: Launch and test**
- App appears on home screen
- Tap to open
- Test all features

---

## ✅ What to Test

### 1. **Login Screen**
```
Test Cases:
☐ Empty fields show error
☐ Wrong password shows error
☐ Correct credentials login works
☐ Each demo account works
☐ Session persists after restart
☐ Demo account buttons work
☐ Loading indicator appears
☐ Can see all 4 demo accounts
```

**Demo Accounts to Test:**
```
Admin:    admin@restaurant.com / admin
Waiter:   waiter1@restaurant.com / waiter1
Kitchen:  kitchen@restaurant.com / kitchen
Finance:  finance@restaurant.com / finance
```

### 2. **Admin Dashboard**
```
Test Cases:
☐ Dashboard loads
☐ 4 KPI cards display:
  ☐ Orders count
  ☐ Revenue amount
  ☐ Tables count
  ☐ Users count
☐ Real-time calculations work
☐ Recent activity list shows
☐ Financial summary displays
☐ No errors in console
☐ Navigation tabs visible
☐ Responsive on all screen sizes
```

### 3. **Tables Screen**
```
Test Cases:
☐ All 12 tables display
☐ Tables in grid layout
☐ Status indicators visible:
  ☐ Green (Available)
  ☐ Red (Occupied)
  ☐ Yellow (Reserved)
☐ Can tap table for details
☐ Table details modal opens
☐ Can see table information
☐ Status updates work
☐ Smooth scrolling if needed
```

### 4. **Menu Screen**
```
Test Cases:
☐ 4 categories visible:
  ☐ Appetizers
  ☐ Main Courses
  ☐ Sides
  ☐ Desserts
☐ Menu items display correctly
☐ Prices show
☐ Item details visible
☐ Can add items to order
☐ Can scroll through items
☐ Search works (if implemented)
☐ Category filtering works
```

### 5. **Kitchen Screen**
```
Test Cases:
☐ Active orders display
☐ Order details visible
☐ Status indicators show:
  ☐ Pending
  ☐ Preparing
  ☐ Ready
☐ Can mark as ready
☐ Completed orders section
☐ Order list updates
☐ Can see preparation time
☐ No errors on updates
```

### 6. **Finance Screen**
```
Test Cases:
☐ Dashboard loads
☐ KPI cards display:
  ☐ Total income
  ☐ Total expenses
  ☐ Profit/loss
☐ Calculations are correct
☐ Transaction list shows
☐ Can filter by date
☐ Charts display (if any)
☐ Real-time updates work
```

### 7. **Expense Screen**
```
Test Cases:
☐ Expense KPIs show
☐ Category breakdown visible
☐ Expense list displays
☐ Can add new expense
☐ Can delete expense
☐ Amounts calculate correctly
☐ Categories organize properly
☐ Data persists after refresh
```

### 8. **Cashier Screen**
```
Test Cases:
☐ Payment modal works
☐ Amount entry works
☐ VAT calculation correct:
  ☐ 15% calculation
  ☐ Total updates
☐ Can select bank
☐ Payment confirmation shows
☐ Receipt displays
☐ Payment summary accurate
☐ Modal can close
```

### 9. **Navigation**
```
Test Cases:
☐ Bottom tabs work
☐ Can switch between screens
☐ Navigation is smooth
☐ No lag when switching
☐ Role-based access works:
  ☐ Admin: All screens
  ☐ Waiter: Limited screens
  ☐ Kitchen: Kitchen only
  ☐ Finance: Finance only
☐ Back button works
☐ Header shows correct title
```

### 10. **Data Persistence**
```
Test Cases:
☐ Logout clears data
☐ Login restores session
☐ Phone restart: session persists
☐ Orders saved locally
☐ Expenses saved locally
☐ Menu cached
☐ No data loss
```

---

## 🎯 Testing by Role

### **Test As Admin**
1. Login: `admin@restaurant.com` / `admin`
2. Should see: All screens + features
3. Can: View all data, manage everything
4. Test: Dashboard, tables, menu, kitchen, finance, expense, cashier

### **Test As Waiter**
1. Login: `waiter1@restaurant.com` / `waiter1`
2. Should see: Limited screens
3. Can: View tables, menu, orders
4. Should NOT see: Finance, Kitchen admin functions

### **Test As Kitchen**
1. Login: `kitchen@restaurant.com` / `kitchen`
2. Should see: Kitchen Display System
3. Can: View orders, update status
4. Should NOT see: Finance, Menu management

### **Test As Finance**
1. Login: `finance@restaurant.com` / `finance`
2. Should see: Finance & Expense screens
3. Can: View financials, manage expenses
4. Should NOT see: Kitchen, Waiter features

---

## 🔍 Performance Testing

### Check Performance
```
Test Cases:
☐ App launches quickly
☐ Screens load instantly
☐ No lag on navigation
☐ No memory leaks
  (Check: Settings > About > Memory)
☐ Smooth scrolling
☐ Animations smooth (60 FPS)
☐ No crashes
☐ No freezes
☐ Data loads quickly
☐ Responsive to touches
```

### Monitor Performance
```bash
# In Expo Go, shake phone to open menu
# Select: Performance Monitor
# Watch: Frame rate, memory usage
```

---

## 🐛 Error Testing

### Test Error Handling
```
Test Cases:
☐ Invalid login shows error
☐ Missing fields show alert
☐ Network errors handled
☐ Empty data shows message
☐ Errors don't crash app
☐ Can recover from error
☐ Error messages clear
☐ Retry buttons work
```

### Check Console for Errors
```bash
# In Expo Go
# Shake phone > View logs
# Should see: ZERO errors
# Should see: ZERO warnings
```

---

## 📊 Checklist Testing

### UI Testing
```
☐ All text readable
☐ Colors consistent
☐ Buttons clickable
☐ Icons visible
☐ Spacing correct
☐ Alignment proper
☐ No overlapping
☐ No cut-off text
☐ All elements visible
☐ Professional appearance
```

### Functionality Testing
```
☐ All buttons work
☐ All forms submit
☐ All calculations correct
☐ All filters work
☐ All searches work
☐ All modals open/close
☐ All transitions smooth
☐ All data displays
☐ All features work
☐ No bugs found
```

### Data Testing
```
☐ Data saves correctly
☐ Data displays correctly
☐ Data persists
☐ No data loss
☐ Data updates work
☐ Calculations accurate
☐ Totals correct
☐ Subtotals correct
☐ Tax calculations right
☐ All values correct
```

---

## 📱 Screen Size Testing

### Test on Different Sizes
```
Test Cases:
☐ Small phones (5.0 inch)
☐ Medium phones (5.5 inch)
☐ Large phones (6.5 inch)
☐ Tablets (10+ inch)
☐ Portrait mode
☐ Landscape mode
☐ Notch devices
☐ All orientations
☐ No text cutoff
☐ Responsive layout
```

---

## 🚀 Before & After Changes

### Before Building APK
1. Test in Expo Go first
2. Verify all screens work
3. Check all features
4. Test all accounts
5. Verify no errors

### After Installing APK
1. Test fresh install
2. Test all features
3. Test demo accounts
4. Verify data persists
5. Check no crashes

---

## ✅ Final Testing Checklist

### Pre-Deployment
```
☐ All 8 screens working
☐ All 4 stores functional
☐ All demo accounts work
☐ Login works
☐ Navigation works
☐ Data persists
☐ No console errors
☐ No console warnings
☐ All features tested
☐ Performance good
☐ No crashes
☐ Responsive design
☐ Ready to deploy
```

---

## 🎯 Test Results Document

### Create Test Report
```
Date: ___________
Tester: __________
Device: _________
OS Version: ______

RESULTS:
☐ All tests PASSED
☐ All features WORKING
☐ No bugs found
☐ Ready for deployment

Issues found (if any):
1. _______________
2. _______________
3. _______________
```

---

## 🔄 Quick Test Flow (15 Minutes)

1. **Login** (2 min)
   - Test admin account
   - Verify login works

2. **Dashboard** (1 min)
   - See all KPI cards
   - Verify calculations

3. **Tables** (2 min)
   - See all 12 tables
   - Tap one for details

4. **Menu** (2 min)
   - Browse categories
   - See prices

5. **Kitchen** (2 min)
   - See active orders
   - Mark one ready

6. **Finance** (2 min)
   - View income tracking
   - Check calculations

7. **Expense** (1 min)
   - Add new expense
   - Verify saved

8. **Cashier** (1 min)
   - Process payment
   - Calculate VAT

9. **Logout** (1 min)
   - Test logout
   - Verify cleared

---

## 📞 Issues & Troubleshooting

### If App Crashes
```
1. Clear Expo cache
2. Restart app
3. Reinstall app
4. Check console logs
5. Report error with log
```

### If Features Don't Work
```
1. Check internet connection
2. Restart app
3. Restart phone
4. Clear app cache
5. Verify demo account used
```

### If Data Doesn't Persist
```
1. Check device storage
2. Check file permissions
3. Restart app
4. Clear app data
5. Reinstall app
```

---

## 🎉 Test Results

After complete testing, you should see:

✅ All 8 screens working perfectly  
✅ All features functioning correctly  
✅ All demo accounts accessible  
✅ No errors in console  
✅ No warnings displayed  
✅ Smooth performance  
✅ Professional UI  
✅ Data persists  
✅ App doesn't crash  
✅ Ready for production  

---

## 📋 Sign-Off

**Testing Complete:**
- Date: __________
- Tester: __________
- Status: **PASSED** ✅

**App is Ready for:**
- [ ] Deployment
- [ ] Sharing with team
- [ ] Publishing to Play Store
- [ ] Production use

---

**Happy Testing!** 🚀
