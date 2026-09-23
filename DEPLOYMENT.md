# 🚀 ELOPIA Coffee - Render Deployment Guide

Complete guide to deploy the ELOPIA Coffee Restaurant Management System to Render with MongoDB Atlas.

---

## 📋 Prerequisites

Before deploying, ensure you have:

- ✅ A [Render](https://render.com) account (free tier available)
- ✅ A [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) account (free tier available)
- ✅ A [GitHub](https://github.com) account
- ✅ Your code pushed to a GitHub repository

---

## 🗄️ Step 1: MongoDB Atlas Setup

### 1.1 Database Configuration

Your MongoDB Atlas credentials:
```
URL: mongodb+srv://ELOPIA:<db_password>@cluster0.ty0i0cb.mongodb.net/?appName=Cluster0
Password: zeryehun102030
```

### 1.2 Configure Network Access

1. Go to [MongoDB Atlas Console](https://cloud.mongodb.com)
2. Navigate to **Network Access** in the left sidebar
3. Click **Add IP Address**
4. Select **Allow Access From Anywhere** (0.0.0.0/0)
   - This is required for Render's dynamic IPs
5. Click **Confirm**

### 1.3 Verify Database Connection

1. Go to **Database** → **Connect**
2. Choose **Connect your application**
3. Verify your connection string matches:
   ```
   mongodb+srv://ELOPIA:zeryehun102030@cluster0.ty0i0cb.mongodb.net/?appName=Cluster0
   ```

---

## 🎯 Step 2: Deploy to Render (Option A - Blueprint)

### 2.1 Using render.yaml (Recommended)

1. **Push your code to GitHub** with the `render.yaml` file in the root directory

2. **Go to Render Dashboard**
   - Visit [https://dashboard.render.com](https://dashboard.render.com)
   - Click **New** → **Blueprint**

3. **Connect Repository**
   - Select your GitHub repository
   - Click **Connect**

4. **Configure Blueprint**
   - Render will automatically detect `render.yaml`
   - Click **Apply**

5. **Set Environment Variables**
   
   For the **API service** (`elopia-coffee-api`):
   - Go to the service → **Environment**
   - Add the following secret variables:
   
   ```
   DB_PASSWORD = zeryehun102030
   MONGODB_URI = mongodb+srv://ELOPIA:<db_password>@cluster0.ty0i0cb.mongodb.net/?appName=Cluster0
   ```
   
   Other variables are auto-configured by the blueprint!

6. **Deploy**
   - Both services will deploy automatically
   - Wait 5-10 minutes for the first deployment

---

## 🎯 Step 3: Deploy to Render (Option B - Manual)

### 3.1 Deploy Backend API

1. **Create New Web Service**
   - Click **New** → **Web Service**
   - Connect your GitHub repository
   - Name: `elopia-coffee-api`

2. **Configure Build Settings**
   ```
   Build Command: npm install && cd packages/frontend && npm install && npm run build
   Start Command: node server.js
   ```

3. **Set Environment Variables**
   ```
   NODE_ENV = production
   PORT = 3001
   MONGODB_URI = mongodb+srv://ELOPIA:<db_password>@cluster0.ty0i0cb.mongodb.net/?appName=Cluster0
   DB_PASSWORD = zeryehun102030
   JWT_SECRET = [Generate random string - click "Generate"]
   SESSION_SECRET = [Generate random string - click "Generate"]
   ```

4. **Configure Health Check**
   - Health Check Path: `/health`

5. **Select Plan**
   - Choose **Free** plan
   - Click **Create Web Service**

### 3.2 Deploy Frontend

1. **Create Static Site**
   - Click **New** → **Static Site**
   - Connect the same repository
   - Name: `elopia-coffee-frontend`

2. **Configure Build Settings**
   ```
   Build Command: cd packages/frontend && npm install && npm run build
   Publish Directory: packages/frontend/dist
   ```

3. **Set Environment Variables**
   ```
   VITE_API_URL = [Your backend API URL from step 3.1]
   ```
   
   Example: `https://elopia-coffee-api.onrender.com`

4. **Configure Redirects/Rewrites**
   - Add rewrite rule: `/*` → `/index.html` (for SPA routing)

5. **Click Create Static Site**

---

## ✅ Step 4: Verify Deployment

### 4.1 Check Backend Health

Visit your API health endpoint:
```
https://your-api-name.onrender.com/health
```

Expected response:
```json
{
  "status": "healthy",
  "service": "ELOPIA Coffee API",
  "database": "connected",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 123.45
}
```

### 4.2 Check Frontend

1. Visit your frontend URL: `https://your-frontend-name.onrender.com`
2. Try logging in with default credentials:
   - **Admin**: `admin` / `admin`
   - **Waiter**: `waiter1` / `waiter1`

### 4.3 Test Features

- ✅ Login works
- ✅ Dashboard loads
- ✅ Can create tables
- ✅ Can add menu items
- ✅ Orders can be placed
- ✅ Data persists after refresh

---

## 🔧 Step 5: Update Frontend API URL

If you deployed manually, update the frontend to use your production API URL:

1. **Go to Frontend Service Settings**
2. **Environment Variables**
3. **Add/Update**:
   ```
   VITE_API_URL = https://your-api-name.onrender.com
   ```
4. **Save Changes** - This will trigger a redeploy

---

## 🔐 Security Checklist

- ✅ MongoDB network access configured for Render IPs
- ✅ Environment variables set as secrets (not committed to git)
- ✅ JWT secrets are randomly generated
- ✅ Default passwords changed after first login
- ✅ CORS configured for your frontend domain

---

## 📊 Monitoring & Logs

### View Logs

**Backend Logs:**
1. Go to your API service dashboard
2. Click **Logs** tab
3. Monitor for errors:
   - ✅ `MongoDB connected successfully`
   - ✅ `Server running on port 3001`

**Frontend Logs:**
1. Go to your Static Site dashboard
2. Click **Logs** tab
3. Check build output

### Common Issues

**Issue: MongoDB Connection Failed**
```
❌ MongoDB connection error: MongoServerError
```
**Solution:**
- Verify `DB_PASSWORD` environment variable is correct
- Check MongoDB Atlas network access allows 0.0.0.0/0
- Verify connection string format

**Issue: Frontend Can't Connect to Backend**
```
Failed to fetch
```
**Solution:**
- Verify `VITE_API_URL` environment variable points to your backend
- Check backend service is running (visit /health endpoint)
- Verify CORS settings in server.js

**Issue: Build Failed**
```
npm ERR! code ENOENT
```
**Solution:**
- Ensure all dependencies are in package.json
- Try manual build command: `npm install && npm run build`

---

## 🔄 Continuous Deployment

Render automatically deploys when you push to your main branch:

1. **Make changes locally**
2. **Commit and push to GitHub**
   ```bash
   git add .
   git commit -m "Update feature"
   git push origin main
   ```
3. **Render auto-deploys** (takes 2-5 minutes)

---

## 📈 Scaling (Optional)

### Upgrade from Free Tier

Free tier limitations:
- Backend sleeps after 15 minutes of inactivity
- 750 hours/month free compute
- Limited bandwidth

To upgrade:
1. Go to service settings
2. Select **Starter** or **Standard** plan
3. Benefits:
   - No sleep/wake delays
   - More compute resources
   - Higher bandwidth

---

## 🆘 Support & Troubleshooting

### Get Help

- **Render Docs**: https://render.com/docs
- **MongoDB Atlas Docs**: https://docs.atlas.mongodb.com
- **GitHub Issues**: [Your repo]/issues

### Quick Diagnostics

```bash
# Test MongoDB connection
curl -X GET https://your-api.onrender.com/health

# Test API endpoint
curl -X GET https://your-api.onrender.com/api/tables

# Check frontend
curl -I https://your-frontend.onrender.com
```

---

## 🎉 Success!

Your ELOPIA Coffee Restaurant Management System is now live!

**Your URLs:**
- 🌐 Frontend: `https://your-frontend-name.onrender.com`
- 🔌 Backend API: `https://your-api-name.onrender.com`
- 💾 Database: MongoDB Atlas (Cluster0)

**Default Credentials:**
- Admin: `admin` / `admin` ⚠️ **Change immediately after first login!**

---

## 📝 Notes

- First request may take 30-60 seconds (free tier cold start)
- Consider upgrading to paid plan for production use
- Regular backups via MongoDB Atlas (automated for paid tiers)
- Monitor usage in Render dashboard

---

**Deployment Date:** 2024
**Version:** 1.0.0
**Deployed By:** ELOPIA Coffee Team
