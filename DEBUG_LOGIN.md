# Login Troubleshooting Guide

## The Problem
You're seeing "Invalid username or password" error even though you're entering the correct credentials.

## Root Cause
Your browser has cached the **old/wrong password** from a previous session. The system remembered `Admin123!@` instead of just `admin`.

## Solution - Clear Browser Cache

### Step 1: Open Browser DevTools
Press **F12** in your browser (or right-click → Inspect)

### Step 2: Clear localStorage
Go to the **Console** tab and paste this command:
```javascript
localStorage.clear()
```
Then press Enter.

### Step 3: Clear Browser Cache
1. Press **Ctrl + Shift + Delete** (or **Cmd + Shift + Delete** on Mac)
2. Select "All time" for time range
3. Check "Cookies and other site data"
4. Check "Cached images and files"
5. Click "Clear data"

### Step 4: Refresh the Page
Press **Ctrl + F5** (or **Cmd + Shift + R** on Mac) to do a hard refresh

### Step 5: Try Login Again
Use these exact credentials (copy-paste if needed):
- **Username:** `admin`
- **Password:** `admin`

## If Still Not Working

### Check 1: Is the mock server running?
Open a terminal and check:
```bash
curl http://localhost:3001/health
```
You should see: `{"status":"ok"...}`

### Check 2: Check the browser console
1. Press F12 to open DevTools
2. Go to **Network** tab
3. Try to login
4. Look for the request `auth/login` (POST)
5. Click it and check the Response:
   - Status should be `200` if successful
   - Response should show: `"success":true`

### Check 3: View API Call Details
In DevTools Console tab, paste:
```javascript
fetch('http://localhost:3001/api/auth/login', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({username: 'admin', password: 'admin'})
}).then(r => r.json()).then(console.log)
```

This will show you exactly what the API returns.

## Complete Reset

If nothing works, do a complete reset:

### 1. Stop all servers
- Stop the mock server (Ctrl + C)
- Stop the frontend dev server (Ctrl + C)

### 2. Clear everything
```bash
# Clear frontend cache
del node_modules\.vite

# Clear browser storage
# (Already done in step 1-2 above)
```

### 3. Restart servers
```bash
# Terminal 1: Start mock server
node mock-server.js

# Terminal 2: Start frontend (from root directory)
npm run dev --workspace=packages/frontend
```

### 4. Test fresh
- Go to http://localhost:5173
- Clear localStorage again (F12 → Console → `localStorage.clear()`)
- Refresh page (Ctrl + F5)
- Login with `admin` / `admin`

## Expected Credentials

These are the only valid accounts:

| Username | Password | Role  |
|----------|----------|-------|
| admin    | admin    | Admin |
| waiter1  | waiter1  | Waiter|
| waiter2  | waiter2  | Waiter|

**Do NOT use:** `Admin123!@`, `password123`, or any other password

## Common Mistakes

❌ **Wrong:** `Admin123!@` (old password, has special characters)
✅ **Correct:** `admin` (lowercase, no special characters)

❌ **Wrong:** `waiter` (incomplete username)
✅ **Correct:** `waiter1` or `waiter2` (complete username)

❌ **Wrong:** Extra spaces before/after username or password
✅ **Correct:** No extra spaces, exactly as shown in the table

