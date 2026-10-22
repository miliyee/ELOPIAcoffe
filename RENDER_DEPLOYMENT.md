# 🚀 Deploy ELOPIA Coffee to Render

## Quick Deploy Steps

### Option 1: Deploy via Render Dashboard (Recommended)

1. **Go to Render Dashboard**: https://dashboard.render.com/

2. **Click "New +" → "Static Site"**

3. **Connect Your Repository**:
   - If using GitHub: Connect your `restaurant-management-system` repository
   - If no Git: Use "Deploy from a public Git repository" or manual upload

4. **Configure the Static Site**:
   ```
   Name: elopia-coffee-frontend
   Root Directory: packages/frontend
   Build Command: npm install && npm run build
   Publish Directory: packages/frontend/dist
   ```

5. **Add Environment Variable**:
   - Key: `VITE_API_URL`
   - Value: `https://elopiacoffe.onrender.com`

6. **Click "Create Static Site"**

7. **Wait for deployment** (usually 2-5 minutes)

8. **Your app will be live at**: `https://elopia-coffee-frontend.onrender.com`

---

### Option 2: Deploy via render.yaml (Infrastructure as Code)

**File already created**: `packages/frontend/render.yaml`

1. **Push your code to GitHub** (when network is stable):
   ```powershell
   cd restaurant-management-system
   git add .
   git commit -m "Add Render deployment config"
   git push origin main
   ```

2. **In Render Dashboard**:
   - Click "New +" → "Blueprint"
   - Select your repository
   - Render will auto-detect `render.yaml`
   - Click "Apply"

---

### Option 3: Manual Upload (No Git needed)

Since you have network issues with GitHub, you can manually upload:

1. **Create a ZIP file** of your `dist` folder:
   ```
   Location: C:\Users\Milion's\Desktop\Desktop\Resturant\restaurant-management-system\packages\frontend\dist
   ```

2. **Use Render's manual deploy**:
   - Go to: https://dashboard.render.com/
   - Create new Static Site
   - Use "Deploy from a public Git repository" OR contact Render support for manual upload option

---

## 🎯 Current Deployment Status

✅ **Production build ready**: `packages/frontend/dist/` (389KB gzipped)
✅ **Render config created**: `packages/frontend/render.yaml`
✅ **Backend API configured**: `https://elopiacoffe.onrender.com`
✅ **Environment variable set**: `VITE_API_URL`

---

## 📋 Render Static Site Settings

Copy these settings when deploying:

| Setting | Value |
|---------|-------|
| **Name** | `elopia-coffee-frontend` |
| **Root Directory** | `packages/frontend` |
| **Build Command** | `npm install && npm run build` |
| **Publish Directory** | `packages/frontend/dist` |
| **Environment Variable** | `VITE_API_URL=https://elopiacoffe.onrender.com` |

---

## 🔧 After Deployment

1. **Get your URL**: `https://elopia-coffee-frontend.onrender.com`
2. **Test cross-device sync**:
   - Open on Device A
   - Open on Device B
   - Create table on A → appears on B instantly ✅
3. **Custom domain** (optional): Add your own domain in Render settings

---

## 🐛 Troubleshooting

### Issue: Build fails on Render
**Solution**: Make sure root directory is set to `packages/frontend`

### Issue: API calls fail
**Solution**: Verify environment variable `VITE_API_URL` is set correctly

### Issue: 404 errors on routes
**Solution**: The `render.yaml` already has rewrite rules configured

---

## 📞 Need Help?

Render Support: https://render.com/docs/static-sites

Your backend is already running on Render at:
`https://elopiacoffe.onrender.com`

Just deploy the frontend and you're done! 🎉
