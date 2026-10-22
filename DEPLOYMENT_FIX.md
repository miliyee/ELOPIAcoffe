# Deployment Fix - Cross-Device Data Sync

## Problem
Data was not syncing across devices/browsers because the app was using `localStorage` (device-specific) instead of the backend API.

## Solution Applied

### 1. Created API Configuration File
- **File**: `packages/frontend/src/config/api.ts`
- Centralizes all API endpoints
- Automatically uses correct URL based on environment:
  - Development: `http://localhost:3001`
  - Production: `https://elopiacoffe.onrender.com`

### 2. Updated Hardcoded URLs
Replaced all hardcoded `localhost:3001` URLs with the API configuration in:
- TablesPage.tsx
- DashboardPage.tsx
- AdminDashboardPage.tsx

## How to Deploy

### Step 1: Verify Backend is Running
Ensure your backend is deployed and running at: `https://elopiacoffe.onrender.com`

Test it:
```bash
curl https://elopiacoffe.onrender.com/api/tables
```

### Step 2: Build Frontend for Production
```bash
cd packages/frontend
npm run build
```

This will:
- Use `.env.production` file
- Set `VITE_API_URL=https://elopiacoffe.onrender.com`
- Create optimized build in `dist/` folder

### Step 3: Deploy Frontend
Deploy the `packages/frontend/dist` folder to your hosting service (Vercel, Netlify, etc.)

### Step 4: Test Cross-Device Sync
1. Open the app on Device A
2. Add/update data (e.g., create a table)
3. Open the app on Device B
4. Verify the data appears on Device B

## Important Notes

### Data Flow (After Fix)
```
Device A → Frontend → API (Backend) → Database
                          ↓
Device B ← Frontend ← API (Backend) ← Database
```

All devices now read/write from the same database through the API.

### Remaining localStorage Usage
Some data still uses localStorage for:
- **User preferences**: Theme, language settings (device-specific, OK)
- **Auth tokens**: Access tokens (security, OK)
- **Temporary cache**: Menu items cache (OK, syncs with API)

### Real-Time Updates
The app polls the API every 3-5 seconds for updates. For true real-time sync, consider implementing WebSocket later.

## Verification Checklist

After deployment, verify:
- [ ] Backend API is accessible from deployed frontend
- [ ] Tables created on one device appear on another
- [ ] Orders sync across devices
- [ ] Menu items sync across devices
- [ ] Finance data syncs across devices
- [ ] Staff attendance syncs across devices
- [ ] Waiter assignments sync across devices

## Troubleshooting

### Issue: Data still not syncing
**Solution**: Check browser console for API errors. Ensure:
1. Backend URL is correct in `.env.production`
2. CORS is enabled on backend for your frontend domain
3. Backend is running and accessible

### Issue: 404 errors on API calls
**Solution**: Verify backend routes exist and are working:
```bash
curl https://elopiacoffe.onrender.com/api/tables
curl https://elopiacoffe.onrender.com/api/users
curl https://elopiacoffe.onrender.com/api/menu-items
```

### Issue: Build fails
**Solution**: 
```bash
cd packages/frontend
rm -rf node_modules package-lock.json
npm install
npm run build
```

## Environment Variables

### Development (.env)
```env
VITE_API_URL=http://localhost:3001
VITE_SOCKET_URL=http://localhost:3001
```

### Production (.env.production)
```env
VITE_API_URL=https://elopiacoffe.onrender.com
VITE_SOCKET_URL=https://elopiacoffe.onrender.com
```

## Next Steps (Optional Improvements)

1. **Implement WebSocket**: For true real-time updates without polling
2. **Add Service Worker**: For offline support and better caching
3. **Implement Optimistic Updates**: Update UI immediately, sync in background
4. **Add Retry Logic**: Auto-retry failed API calls
5. **Add Loading States**: Show when data is syncing

---

**Status**: ✅ Ready for deployment
**Last Updated**: $(date)
