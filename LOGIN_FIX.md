# Login Issue - Complete Solution

## The Problem
You're seeing **"Invalid username or password"** error on the login page, even though you're entering what you think are the correct credentials.

## Why This Happens
Your browser has **cached old/wrong credentials** from a previous attempt (e.g., `Admin123!@` instead of just `admin`).

## The Fix (3 Steps)

### ✅ Step 1: Clear Browser Storage
1. Go to login page: http://localhost:5173/login
2. Press **F12** to open DevTools
3. Click the **Console** tab
4. Copy and paste this:
   ```javascript
   localStorage.clear()
   ```
5. Press **Enter**

### ✅ Step 2: Hard Refresh the Page
Press **Ctrl + F5** (Windows) or **Cmd + Shift + R** (Mac)

This forces the browser to reload everything from scratch.

### ✅ Step 3: Login with Correct Credentials

The **ONLY valid accounts** are:

| Username | Password | Role   |
|----------|----------|--------|
| `admin`  | `admin`  | Admin  |
| `waiter1`| `waiter1`| Waiter |
| `waiter2`| `waiter2`| Waiter |

⚠️ **IMPORTANT:**
- No special characters
- No spaces
- Lowercase only
- Exactly as shown in the table

### Example: Login as Admin
1. Username field: type `admin`
2. Password field: type `admin`
3. Click "Login"
4. You should see the Dashboard

## Verify the Setup is Working

### Option A: Test from Browser Console
1. Press F12
2. Go to Console tab
3. Paste this command:
   ```javascript
   fetch('http://localhost:3001/api/auth/login', {
     method: 'POST',
     headers: {'Content-Type': 'application/json'},
     body: JSON.stringify({username: 'admin', password: 'admin'})
   }).then(r => r.json()).then(d => console.log(d.data.user))
   ```
4. You should see the user object printed

### Option B: Run PowerShell Test Script
```bash
powershell TEST_LOGIN.ps1
```

This will:
- Check if mock server is running
- Test login for all 3 accounts
- Show you the response from each

### Option C: Check Mock Server Logs
1. Look at the terminal where `mock-server.js` is running
2. You should see logs like:
   ```
   POST /api/auth/login
   Login attempt: { username: 'admin', password: 'admin' }
   Match found: YES
   ```

## Complete Reset (If Nothing Works)

### 1. Stop All Services
- Stop mock server: Press **Ctrl + C** in its terminal
- Stop frontend dev: Press **Ctrl + C** in its terminal

### 2. Clear Everything
```bash
# Clear browser storage
# (F12 → Console → localStorage.clear())

# Delete cache files (optional)
rm -r node_modules/.vite
```

### 3. Start Fresh
```bash
# Terminal 1: Mock Server
node mock-server.js

# Terminal 2: Frontend Dev
npm run dev --workspace=packages/frontend
```

### 4. Test
- Open http://localhost:5173
- F12 → Console → `localStorage.clear()`
- **Ctrl + F5** to hard refresh
- Login with: `admin` / `admin`

## Still Not Working?

### Check 1: Is Mock Server Running?
```bash
curl http://localhost:3001/health
```
Should return: `{"status":"ok"...}`

### Check 2: Check Browser Network Tab
1. F12 → Network tab
2. Try to login
3. Look for request: `POST auth/login`
4. Click it
5. Check **Response tab** - should show:
   ```json
   {
     "success": true,
     "data": {
       "user": {...},
       "accessToken": "..."
     }
   }
   ```

### Check 3: Check Frontend Dev Server
- Terminal running `npm run dev` should show:
  ```
  ➜  Local:   http://localhost:5173/
  ```
- No errors should appear

## What Each Role Can Do

### Admin (`admin` / `admin`)
- Access Dashboard
- View Admin Panel
- View Cashier & Finance sections
- Manage tables
- Manage waiters

### Waiter (`waiter1` / `waiter1` or `waiter2` / `waiter2`)
- Access Waiter Dashboard
- View table calls
- Accept calls
- Take orders
- Complete orders

## Complete Table Call Workflow (After Login)

1. **Login** as admin or waiter1
2. **Go to Tables** section
3. **Create a Table** (if needed): Click "+ Add Table", enter number like "1"
4. **Table Calls Waiter**: Click "📞 Call" button
5. **Waiter Accepts**: Go to Waiter section, see the call, click "Accept"
6. **Order Complete**: Click "✓ Order Complete" to reset table

## Files to Reference

- `SETUP_GUIDE.md` - Full setup instructions
- `DEBUG_LOGIN.md` - Detailed debugging guide
- `TEST_LOGIN.ps1` - Automated test script
- `mock-server.js` - See the seed accounts at the top

