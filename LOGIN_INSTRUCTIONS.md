# Login Instructions

## 🔧 Fixed Issue
The browser's autofill was inserting a saved password (`Admin123!@`) instead of the correct password (`admin`). This has been fixed by clearing browser autofill on page load.

## ✅ How to Login

### Option 1: Use Quick Login Buttons (RECOMMENDED)
1. Open http://localhost:5173
2. Scroll down to "Quick Login (FOR TESTING)" section
3. Click one of the colored buttons:
   - 🔵 **Login as Admin** - for admin account
   - 🟢 **Login as Waiter 1** - for waiter1 account
   - 🟣 **Login as Waiter 2** - for waiter2 account

✅ This is the fastest and most reliable method.

### Option 2: Manual Form Entry
1. Open http://localhost:5173
2. Enter username: `admin`
3. Enter password: `admin`
4. Click "Login" button

**Important:** The browser autocomplete should now be cleared, so enter credentials manually if needed.

### Option 3: Guest Access
1. Click "Guest Access" button
2. Access the app without authentication

## 📋 Test Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin` |
| Waiter 1 | `waiter1` | `waiter1` |
| Waiter 2 | `waiter2` | `waiter2` |

## 🔍 Troubleshooting

**Still getting "Invalid username or password"?**

1. **Use Quick Login buttons** - Most reliable method
2. **Check browser console** (F12):
   - Look for login logs
   - Check if credentials match test credentials
3. **Try clearing browser cache** (Ctrl+Shift+Delete)
4. **Try incognito/private window** to avoid browser autofill

**Servers not running?**

Check if both are running:
- ✅ Frontend: http://localhost:5173
- ✅ API: http://localhost:3001

If not, restart:
```
Frontend: npm run dev --workspace=packages/frontend
API: node mock-server.js
```

## 🎯 After Login

Once logged in as **admin**, you can:

1. Go to **Menu Mgmt** in bottom navigation
2. Create menu items with prices in ብር
3. Items will persist across page refreshes
4. View items in multiple categories

Enjoy! 🎉
