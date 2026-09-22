# 🚀 Render Deployment - Quick Setup Guide

## Step 1: MongoDB Atlas Setup

1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free cluster (if you don't have one)
3. Create database user with username and password
4. Network Access → Add IP: `0.0.0.0/0` (allow from anywhere)
5. Get connection string (looks like this):

```
mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
```

6. Replace `USERNAME`, `PASSWORD`, and add database name `/elopia-coffee` before the `?`:

```
mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/elopia-coffee?retryWrites=true&w=majority
```

---

## Step 2: Render Backend Service

### Create Web Service
1. Dashboard → New → Web Service
2. Connect your GitHub repository
3. Use these settings:

**Basic Settings:**
```
Name: elopia-coffee-api
Region: Choose closest to you
Branch: main
Root Directory: restaurant-management-system
Runtime: Node
```

**Build & Deploy:**
```
Build Command: npm install
Start Command: node server.js
```

**Environment Variables** (Add these in Environment tab):
```
NODE_ENV=production
PORT=3001
MONGODB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/elopia-coffee?retryWrites=true&w=majority
```

4. Click "Create Web Service"
5. Wait for deployment (5-10 minutes)
6. **Copy the URL** (will look like: `https://elopia-coffee-api.onrender.com`)

---

## Step 3: Render Frontend Service

### Create Static Site
1. Dashboard → New → Static Site
2. Connect same GitHub repository
3. Use these settings:

**Basic Settings:**
```
Name: elopia-coffee
Branch: main
Root Directory: restaurant-management-system
```

**Build Settings:**
```
Build Command: cd packages/frontend && npm install && npm run build
Publish Directory: packages/frontend/dist
```

**Environment Variables:**
```
VITE_API_URL=https://elopia-coffee-api.onrender.com
```
*Replace with your actual backend URL from Step 2*

4. Click "Create Static Site"
5. Wait for deployment (5-10 minutes)
6. **Your app is live!** (URL will be: `https://elopia-coffee.onrender.com`)

---

## Step 4: Test Deployment

### Test Backend Health
```bash
curl https://elopia-coffee-api.onrender.com/health
```

Expected response:
```json
{
  "status": "healthy",
  "service": "ELOPIA Coffee API",
  "database": "connected",
  "timestamp": "...",
  "uptime": 123
}
```

### Test Login
```bash
curl -X POST https://elopia-coffee-api.onrender.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}'
```

### Access Frontend
1. Open `https://elopia-coffee.onrender.com`
2. Login with: **admin / admin**
3. Test features:
   - Create a table
   - View menu
   - Call waiter

---

## 📋 Copy-Paste Environment Variables

### For Backend Service (elopia-coffee-api)

```env
NODE_ENV=production
PORT=3001
MONGODB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/elopia-coffee?retryWrites=true&w=majority
```

### For Frontend Service (elopia-coffee)

```env
VITE_API_URL=https://elopia-coffee-api.onrender.com
```

---

## ⚠️ Important Notes

1. **Free Tier Limitation**: Render free tier spins down after 15 minutes of inactivity
   - First request after inactivity will be slow (30-60 seconds)
   - Solution: Upgrade to paid plan or use a ping service

2. **MongoDB Atlas Free Tier**: 512MB storage
   - Sufficient for small to medium restaurant
   - Upgrade if you exceed limits

3. **CORS**: Backend is configured to allow all origins (`*`)
   - For production, update to specific frontend URL in `server.js`:
   ```javascript
   res.setHeader('Access-Control-Allow-Origin', 'https://elopia-coffee.onrender.com');
   ```

4. **HTTPS**: Render automatically provides SSL certificates
   - All traffic is encrypted
   - No additional configuration needed

---

## 🔧 Update Frontend API URL in Code (Optional)

If you want to hardcode the production API URL instead of using environment variables:

**File**: `packages/frontend/src/config.ts` (create if doesn't exist)
```typescript
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
```

Then use in API calls:
```typescript
import { API_URL } from '../config';

fetch(`${API_URL}/api/tables`)
```

---

## 🎉 That's It!

Your ELOPIA Coffee system should now be live and accessible from anywhere!

**URLs:**
- Frontend: `https://elopia-coffee.onrender.com`
- Backend API: `https://elopia-coffee-api.onrender.com`
- Health Check: `https://elopia-coffee-api.onrender.com/health`

**Default Login:**
- Username: `admin`
- Password: `admin`

---

## 📞 Need Help?

Check these if something doesn't work:
1. Render Dashboard → Your Service → Logs (check for errors)
2. MongoDB Atlas → Database → Browse Collections (verify data)
3. Browser Console (F12) → Check for network errors
4. Backend health endpoint (should show "database": "connected")
