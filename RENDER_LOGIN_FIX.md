# 🔧 RENDER LOGIN FIX - Environment Variable Required

## Problem
Login is failing because the frontend doesn't know the production API URL.

## Solution
Add environment variable to Render so the frontend knows to connect to the production backend.

## Step-by-Step Fix:

### 1. Go to Render Dashboard
Visit: https://dashboard.render.com

### 2. Select Your Service
Click on: **elopia-coffee-api**

### 3. Go to Environment Variables
- Click **Environment** in the left sidebar
- Or go to **Settings** → **Environment**

### 4. Add This Environment Variable

Click **Add Environment Variable** and add:

```
Key: VITE_API_URL
Value: https://elopiacoffe.onrender.com
```

**IMPORTANT:** The key MUST start with `VITE_` for Vite to include it in the build!

### 5. Save and Redeploy

- Click **Save Changes**
- Render will automatically trigger a new deployment
- Wait 2-3 minutes for the build to complete

### 6. Test Login

After deployment completes:
1. Go to: https://elopiacoffe.onrender.com/login
2. Hard refresh: **Ctrl + Shift + R**
3. Login with:
   - Username: `admin`
   - Password: `admin`

## Why This Works

Without `VITE_API_URL`, the frontend uses the fallback:
```
http://localhost:3001
```

This works locally but fails in production because:
- Production frontend tries to connect to localhost (doesn't exist)
- Needs to connect to the Render URL instead

With `VITE_API_URL` set to production URL:
```
https://elopiacoffe.onrender.com
```

The frontend correctly connects to the production backend!

## Alternative: Check Browser Console

After adding the environment variable and redeploying, open browser console (F12) and look for:

```
[API CONFIG] Base URL: https://elopiacoffe.onrender.com
```

If you see `http://localhost:3001`, the environment variable didn't work and you need to:
1. Make sure the key is exactly: `VITE_API_URL` (case-sensitive)
2. Make sure Render redeployed after adding it
3. Hard refresh the browser

## Verification

Test the API directly in browser console:
```javascript
fetch('https://elopiacoffe.onrender.com/api/auth/login', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({username: 'admin', password: 'admin'})
}).then(r => r.json()).then(console.log)
```

Should return:
```json
{
  "success": true,
  "data": {
    "accessToken": "token-...",
    "user": {"username": "admin", "role": "admin", ...}
  }
}
```
