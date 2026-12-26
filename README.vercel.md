# Vercel Deployment Guide - ELOPIA Coffee

## Quick Deploy to Vercel

### 1. Push to GitHub
```bash
git add .
git commit -m "feat: add Vercel deployment configuration"
git push origin main
```

### 2. Import to Vercel
1. Go to https://vercel.com/new
2. Import your GitHub repository: `miliyee/ELOPIAcoffe`
3. Vercel will auto-detect the `vercel.json` configuration

### 3. Configure Environment Variables
In Vercel Dashboard → Settings → Environment Variables, add:

**Required:**
```
MONGODB_URI=mongodb+srv://username:<db_password>@cluster.mongodb.net/elopia-coffee
DB_PASSWORD=your_mongodb_password
JWT_SECRET=your_jwt_secret_key
NODE_ENV=production
```

**Optional:**
```
PORT=3001
```

### 4. Deploy
Click **"Deploy"** - Vercel will:
1. Build the frontend with Vite
2. Deploy server.js as a serverless function
3. Configure automatic routing (API → server.js, static → frontend)

## Architecture on Vercel

```
Your Domain (e.g., elopia.vercel.app)
│
├── /api/*          → server.js (Node.js serverless function)
├── /health         → server.js (health check)
└── /*              → Frontend static files (React/Vite)
```

## Key Features

✅ **Automatic HTTPS** - Vercel provides free SSL
✅ **Global CDN** - Fast static file delivery
✅ **Serverless Functions** - Auto-scaling Node.js backend
✅ **Git Integration** - Auto-deploy on push to main
✅ **Environment Variables** - Secure secret management
✅ **Preview Deployments** - Test PRs before merging

## Differences from Render

| Feature | Render | Vercel |
|---------|--------|--------|
| **Backend** | Always-on web service | Serverless functions |
| **Frontend** | Served by Node.js | CDN static hosting |
| **Database** | Persistent connections | Connection pooling needed |
| **Pricing** | $7/month (always running) | Free tier (99% use cases) |
| **Cold Starts** | None | First request ~1-2s |
| **Region** | Single region | Global edge network |

## MongoDB Connection

⚠️ **Important:** Vercel uses serverless functions, so:
- Use MongoDB Atlas (cloud database)
- Enable connection pooling
- Set `maxPoolSize` and `minPoolSize` in connection string

Example:
```
mongodb+srv://user:pass@cluster.net/db?maxPoolSize=10&minPoolSize=2
```

## Post-Deployment

1. **Test all endpoints:**
   - `https://your-domain.vercel.app/health`
   - `https://your-domain.vercel.app/api/users`
   - Login functionality

2. **Update frontend API config** (if needed):
   - Vercel auto-detects same-origin
   - No code changes required!

3. **Monitor logs:**
   - Vercel Dashboard → Functions → Logs
   - Real-time function invocation logs

## Troubleshooting

### "Module not found" errors
- Run `npm install` in root and packages/frontend
- Commit `package-lock.json` files

### CORS errors
- Check Vercel logs for blocked origins
- Update `server.js` CORS config to include Vercel domain

### Database connection timeout
- Check MongoDB Atlas whitelist (allow 0.0.0.0/0 for Vercel)
- Verify MONGODB_URI environment variable

### 404 on refresh
- Already handled by `vercel.json` routing
- All paths route to index.html for SPA

## Rollback

If something breaks:
1. Go to Vercel Dashboard → Deployments
2. Find previous working deployment
3. Click "..." → "Promote to Production"

## Support

- Vercel Docs: https://vercel.com/docs
- Dashboard: https://vercel.com/dashboard
- Status: https://www.vercel-status.com/
