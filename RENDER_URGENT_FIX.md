# 🚨 URGENT: Fix Render Deployment - Network Error

## Problem
- Your app at **elopiacoffe.onrender.com** shows "Network Error"
- This means the backend server is not running or can't connect to MongoDB Atlas

## Solution: Set Environment Variables in Render Dashboard

### Step 1: Go to Render Dashboard
1. Open https://dashboard.render.com
2. Login with your account
3. Find your service: **elopia-coffee-api**

### Step 2: Set Environment Variables
Click on **Environment** tab, then add these variables:

| Key | Value | Secret? |
|-----|-------|---------|
| `NODE_ENV` | `production` | No |
| `PORT` | `3001` | No |
| `MONGODB_URI` | `mongodb+srv://ELOPIA:zeryehun102030@cluster0.ty0i0cb.mongodb.net/elopia-coffee?retryWrites=true&w=majority&appName=Cluster0` | No |
| `DB_PASSWORD` | `zeryehun102030` | **YES** (mark as secret) |
| `JWT_SECRET` | Click "Generate Value" | **YES** |

### Step 3: Manual Deploy
1. Go to **Manual Deploy** section
2. Click **"Clear build cache & deploy"**
3. Wait 5-10 minutes for deployment to complete

### Step 4: Verify Backend is Running
Open this URL in browser:
```
https://elopiacoffe.onrender.com/health
```

You should see:
```json
{
  "status": "healthy",
  "service": "ELOPIA Coffee API",
  "database": "connected",
  "timestamp": "..."
}
```

## Alternative: Use Local Network Instead

If you want to **use your local server** from your phone/tablet:

### Make Sure Both Servers Are Running:
1. Backend: `node server.js` (port 3001)
2. Frontend: `npx vite` (port 5173)

### Access from Phone:
**Instead of elopiacoffe.onrender.com, use:**
```
http://172.20.10.7:5173
```

**Requirements:**
- Phone must be on **same WiFi** as your computer
- Your computer must be running both servers

## Why Network Error Happens

The frontend (on Render) tries to call the backend API at:
```
https://elopiacoffe.onrender.com/api/auth/login
```

If the backend is not running or MongoDB is not connected, you get "Network Error".

## Recommended Solution

**Option A: Use Local Network** (Easiest - Already Working)
- Access: `http://172.20.10.7:5173` from devices on same WiFi
- No Render setup needed
- Data syncs via MongoDB Atlas

**Option B: Fix Render Deployment** (For internet access)
- Follow steps above to set environment variables
- Wait for deployment to complete
- Access from anywhere: `https://elopiacoffe.onrender.com`

## Current System Status

✅ **Local System**: WORKING
- Backend: Connected to MongoDB Atlas
- Frontend: Running on localhost:5173
- Network Access: http://172.20.10.7:5173

❌ **Render Deployment**: NOT WORKING
- Needs environment variables configured
- Needs manual deployment trigger

## Quick Test

**Test Local Network Access:**
On your phone, open: `http://172.20.10.7:5173`

**Test Render Backend:**
On your phone, open: `https://elopiacoffe.onrender.com/health`

If health check fails = Render backend is down
If health check works = Frontend can't reach backend (CORS or URL issue)
