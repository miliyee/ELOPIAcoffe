# Logo 404 Errors - Fixed

## Problem
The browser console was showing repeated 404 errors for `/api/system/logo` on every page load.

## Root Cause
1. The application tries to load a system logo from the backend on every page
2. If no logo file exists (fresh installation), the backend returned 404
3. Browsers automatically log 404 responses in the console

## Solution Applied

### Backend Changes
**File**: `mock-server.js`

Changed the `/api/system/logo` GET endpoint to return:
- `200 OK` with logo data if file exists
- `204 No Content` (instead of 404) if file doesn't exist

This prevents the browser from logging error messages while still indicating "no logo available."

```javascript
// Return 204 No Content instead of 404 to suppress console errors
res.writeHead(204);
res.end();
```

### Frontend Changes
**Files Updated**:
- `packages/frontend/src/pages/LoginPage.tsx`
- `packages/frontend/src/pages/WaiterPage.tsx`
- `packages/frontend/src/components/SystemLogo.tsx`

Improved error handling to silently catch and handle missing logos:
```typescript
try {
  const response = await fetch('/api/system/logo');
  if (response.ok) {
    // Load logo
  }
  // Silently ignore 404 - no logo uploaded yet
} catch (err) {
  // Silently ignore fetch errors
}
```

## Result
✅ No more 404 errors in console  
✅ App still works perfectly without a logo  
✅ Logo upload functionality remains intact  
✅ Existing logos continue to load normally  

## Testing
1. Refresh the application: http://localhost:5173
2. Check browser console - should see no 404 errors
3. The app displays normally without a logo (shows default icon or empty space)
4. Upload a logo through admin interface - it will appear immediately

## Date
2026-09-19
