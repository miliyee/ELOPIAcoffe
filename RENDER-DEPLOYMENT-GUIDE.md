# 🚀 Render Deployment Guide - ELOPIA Coffee

## Current Status: ✅ ALL CHANGES PUSHED TO GITHUB

**Latest Commit**: b70a710 - "docs: add deployment checklist and testing guide"

All critical fixes are committed and pushed:
- ✅ JWT authentication implemented
- ✅ Bcrypt password hashing active
- ✅ Frontend built successfully
- ✅ All dependencies added to package.json

---

## 📋 STEP-BY-STEP DEPLOYMENT

### Step 1: Access Render Dashboard
1. Go to: **https://dashboard.render.com**
2. Login with your account
3. Find your service: **elopiacoffe** (or similar name)

### Step 2: Verify Environment Variables (CRITICAL!)

Click on your service → **Environment** tab

Ensure these variables are set:

```env
PORT=3001
NODE_ENV=production
MONGODB_URI=mongodb+srv://ELOPIA:zeryehun102030@cluster0.ty0i0cb.mongodb.net/elopia-coffee?retryWrites=true&w=majority&appName=Cluster0
JWT_SECRET=elopia-coffee-secure-jwt-secret-2024
```

**🚨 CRITICAL**: `JWT_SECRET` MUST be added! Without it, JWT authentication will fail.

### Step 3: Verify Build Settings

**Build Command:**
```bash
npm install && cd packages/frontend && npm install && npm run build && cd ../..
```

**Start Command:**
```bash
node server.js
```

**Root Directory:** 
```
(leave empty or set to repository root)
```

### Step 4: Deploy

#### Option A: Auto-Deploy (Recommended)
If auto-deploy is enabled:
- Render will automatically detect the new commits
- Wait 5-10 minutes for deployment
- Check the **Logs** tab for progress

#### Option B: Manual Deploy
If auto-deploy is disabled:
1. Click **Manual Deploy** button (top right)
2. Select **Deploy latest commit**
3. Click **Deploy**
4. Wait 5-10 minutes

### Step 5: Monitor Deployment

Watch the **Logs** tab for these messages:

#### Success Indicators:
```
✅ Installing dependencies...
✅ Building frontend...
✅ Starting server...
✅ MongoDB connected successfully
✅ Server running on port 3001
```

#### Error Indicators (Need to Fix):
```
❌ JWT_SECRET not found
❌ MongoDB connection failed
❌ bcrypt build error
```

---

## 🧪 POST-DEPLOYMENT TESTING

### Test 1: Health Check
Open in browser:
```
https://elopiacoffe.onrender.com/health
```

**Expected Response:**
```json
{"status":"ok","message":"Server is running"}
```

### Test 2: Frontend Access
Open in browser:
```
https://elopiacoffe.onrender.com
```

**Expected**: ELOPIA Coffee login page loads

### Test 3: Login with Admin
1. Enter username: `admin`
2. Enter password: `admin`
3. Click Login

**Expected**: 
- Redirects to admin dashboard
- No 401 errors in console
- Check browser DevTools > Network tab:
  - Login response should have `accessToken` starting with "eyJ"

### Test 4: Verify JWT Token
1. Open browser DevTools > Network tab
2. Login as admin
3. Find the `/api/auth/login` request
4. Copy the `accessToken` from response
5. Go to: **https://jwt.io**
6. Paste the token

**Expected Token Payload:**
```json
{
  "userId": "...",
  "username": "admin",
  "role": "admin",
  "iat": 1234567890,
  "exp": 1234654290
}
```

### Test 5: Password Migration
1. Check Render Logs after first login
2. Search for: `"Auto-migrating password to bcrypt"`

**Expected**: Should see migration messages for each user's first login

### Test 6: Cross-Device Waiter Calls
1. Open app on Device A (or different browser)
2. Login as waiter
3. Open app on Device B
4. Login as same or different waiter
5. Create a waiter call on Device A
6. Check if it appears on Device B within 10-20 seconds

**Expected**: Calls sync across devices

---

## 🔍 TROUBLESHOOTING

### Issue: Build Failed

**Check Render Logs for:**
- npm install errors
- Frontend build errors
- Missing dependencies

**Fix:**
1. Ensure `package.json` includes `jsonwebtoken` and `bcrypt`
2. Check build command is correct
3. Try clearing Render build cache: Settings > Clear build cache

### Issue: 401 Unauthorized on Login

**Cause**: JWT_SECRET not set or mismatch

**Fix:**
1. Go to Render Dashboard > Environment
2. Add: `JWT_SECRET=elopia-coffee-secure-jwt-secret-2024`
3. Click **Save Changes**
4. Redeploy

### Issue: Server Won't Start

**Check Logs for:**
- Port binding errors
- MongoDB connection errors
- Missing environment variables

**Fix:**
1. Verify all environment variables are set
2. Check MongoDB Atlas IP whitelist (should allow 0.0.0.0/0)
3. Verify start command: `node server.js`

### Issue: bcrypt Error

**Error Message:**
```
Error: Cannot find module 'bcrypt'
```

**Fix:**
1. Render should build native bindings automatically
2. If it fails, check Render logs for build warnings
3. Try redeploying (sometimes fixes native module builds)

### Issue: Frontend Shows Blank Page

**Check:**
1. Browser console for errors
2. Network tab for failed API calls
3. Verify frontend was built: check for `packages/frontend/dist/` in logs

**Fix:**
1. Ensure build command includes: `cd packages/frontend && npm run build`
2. Check server.js serves static files from correct path
3. Verify API_BASE_URL in frontend config

---

## 📊 VERIFICATION CHECKLIST

After deployment, verify:

- [ ] Service shows "Live" status (green dot)
- [ ] Health check responds: `/health`
- [ ] Frontend loads: `https://elopiacoffe.onrender.com`
- [ ] Login works with admin/admin
- [ ] JWT token is real (starts with "eyJ")
- [ ] Server logs show "MongoDB connected"
- [ ] No 401/403 errors in browser console
- [ ] Waiter calls sync across devices
- [ ] Orders route to correct kitchen
- [ ] Password migration happens on first login

---

## 🔐 SECURITY VERIFICATION

### Check JWT Implementation
```bash
curl -X POST https://elopiacoffe.onrender.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}'
```

**Token should start with:** `eyJ...` (real JWT)
**Token should NOT be:** `token-123...` (fake token)

### Check Password Hashing
1. Login to MongoDB Atlas
2. Browse `elopia-coffee` database
3. Open `users` collection
4. Check password field

**Should look like:** `$2b$10$...` (bcrypt hash)
**Should NOT be:** `admin` (plain text)

---

## 📈 PERFORMANCE MONITORING

### Response Times (Target)
- Health check: < 100ms
- Login: < 500ms
- API calls: < 200ms

### API Polling (Optimized)
- Active window: 10-20 seconds
- Hidden window: 60-120 seconds
- Total: < 500 requests/hour

### Memory Usage
- Typical: 100-300 MB
- Max: < 512 MB

---

## 🆘 NEED HELP?

### Render Logs
**How to Access:**
1. Render Dashboard > Your Service
2. Click **Logs** tab
3. Watch real-time logs

**What to Look For:**
- Server startup messages
- MongoDB connection status
- Login attempts and errors
- JWT/bcrypt messages

### Environment Variables
**How to Check:**
1. Render Dashboard > Your Service
2. Click **Environment** tab
3. Verify all 4 variables are set

### Deployment History
**How to Check:**
1. Render Dashboard > Your Service
2. Click **Events** tab
3. See all deployments and their status

---

## ✅ DEPLOYMENT COMPLETE!

Once deployed successfully, you should see:

1. **Render Dashboard**: Service shows "Live" (green dot)
2. **Browser**: Login page loads at `https://elopiacoffe.onrender.com`
3. **Login**: Works with admin/admin
4. **Console**: No 401 errors
5. **Logs**: "MongoDB connected successfully"
6. **JWT**: Tokens start with "eyJ"
7. **Security**: Passwords hashed in MongoDB

---

## 🎯 DEFAULT CREDENTIALS

```
Admin:   admin / admin
Kitchen: kitchen / kitchen  
Waiter:  waiter / waiter
```

**Note**: Passwords will be auto-migrated to bcrypt on first login after deployment.

---

## 📞 SUPPORT

**Repository**: https://github.com/miliyee/ELOPIAcoffe  
**MongoDB Atlas**: https://cloud.mongodb.com  
**JWT Debugger**: https://jwt.io

**Documentation:**
- `DEEP-FIX-SUMMARY.md` - All fixes explained
- `DEPLOYMENT-CHECKLIST.md` - Testing procedures
- `RENDER-DEPLOYMENT-GUIDE.md` - This guide

---

**Prepared by**: Kiro AI  
**Status**: ✅ READY TO DEPLOY  
**Version**: 1.0.0
