# ELOPIA Coffee - Render Deployment Guide

## 🚀 Quick Deployment Steps

### 1. Prepare Your Repository

```bash
# Make sure all files are committed
git add .
git commit -m "Prepare for Render deployment"
git push origin master
```

### 2. Create Render Account
- Go to https://render.com
- Sign up or log in
- Connect your GitHub/GitLab account

### 3. Deploy Using Blueprint (Recommended)

1. Click "New" → "Blueprint"
2. Connect your repository
3. Render will automatically detect `render.yaml`
4. Click "Apply" to deploy both services

### 4. Manual Deployment (Alternative)

#### Deploy Backend API:
1. Click "New" → "Web Service"
2. Connect repository
3. Configure:
   - **Name**: `elopia-coffee-api`
   - **Build Command**: `npm install`
   - **Start Command**: `node mock-server.js`
   - **Environment**: Node
4. Add environment variables (see below)
5. Click "Create Web Service"

#### Deploy Frontend:
1. Click "New" → "Static Site"
2. Connect repository
3. Configure:
   - **Name**: `elopia-coffee-frontend`
   - **Build Command**: `cd packages/frontend && npm install && npm run build`
   - **Publish Directory**: `packages/frontend/dist`
4. Add environment variables (see below)
5. Click "Create Static Site"

---

## 📋 Environment Variables

### Backend API Service
Copy and paste these in Render Dashboard → Your Service → Environment:

```
NODE_ENV=production
PORT=3001
```

### Frontend Static Site
Copy and paste these in Render Dashboard → Your Static Site → Environment:

```
VITE_API_URL=https://your-api-service-name.onrender.com
```

**Important**: Replace `your-api-service-name` with your actual Render backend service URL!

---

## 🔧 Required File Updates Before Deployment

### Update API URL in Frontend

You need to update the API URL from localhost to your Render backend URL.

**Files to update:**
1. `packages/frontend/src/pages/*.tsx` - Replace all `http://localhost:3001` with your Render API URL
2. Or create `.env` file in `packages/frontend/`:

```env
VITE_API_URL=https://your-api-service-name.onrender.com
```

Then update code to use:
```typescript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
fetch(`${API_URL}/api/menu`, ...)
```

---

## 📁 Project Structure

```
restaurant-management-system/
├── packages/
│   ├── frontend/          # React + Vite (Static Site)
│   └── backend/           # Node.js API (Not used, using mock-server)
├── mock-server.js         # Simple Node.js server (Web Service)
├── render.yaml            # Render Blueprint configuration
└── package.json           # Root workspace config
```

---

## ✅ Deployment Checklist

- [ ] All code committed to Git
- [ ] Repository pushed to GitHub/GitLab
- [ ] `render.yaml` file created
- [ ] Render account created
- [ ] Backend service deployed
- [ ] Frontend service deployed
- [ ] Environment variables configured
- [ ] API URL updated in frontend code
- [ ] Test login: admin/admin
- [ ] Test waiter: waiter1/waiter1
- [ ] Test menu display
- [ ] Test QR code generation

---

## 🌐 Access Your Application

After deployment:

- **Frontend**: `https://elopia-coffee-frontend.onrender.com`
- **Backend API**: `https://elopia-coffee-api.onrender.com`

---

## 🔒 Default Login Credentials

```
Admin Account:
Username: admin
Password: admin

Waiter Account 1:
Username: waiter1
Password: waiter1

Waiter Account 2:
Username: waiter2
Password: waiter2
```

**⚠️ Important**: Change these credentials after first login!

---

## 🐛 Troubleshooting

### Build Fails
- Check build logs in Render dashboard
- Ensure `package.json` has all dependencies
- Verify Node version (use Node 18+)

### API Connection Failed
- Verify VITE_API_URL is set correctly
- Check CORS settings in mock-server.js
- Ensure backend service is running

### Static Assets Not Loading
- Check publish directory: `packages/frontend/dist`
- Verify build command completes successfully
- Check for 404 errors in browser console

---

## 📞 Support

For deployment issues:
1. Check Render status: https://status.render.com
2. Review Render docs: https://render.com/docs
3. Check build logs in Render dashboard

---

## 🎉 Success!

Once deployed, your ELOPIA Coffee restaurant management system will be live and accessible worldwide!

**Next Steps:**
1. Share the frontend URL with your team
2. Create real user accounts
3. Add your menu items
4. Generate QR codes for tables
5. Start managing your restaurant!
