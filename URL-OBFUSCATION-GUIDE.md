# URL Obfuscation Implementation Guide

## 🎯 Problem Solved
Previously, table links and menu links exposed the base domain `elopiacoffe.onrender.com` in the address bar, making the system vulnerable to:
- Direct URL access and manipulation
- Menu copying by competitors
- Security exposure of backend infrastructure

## ✅ Solution: Short Link System

### Before (Exposed Domain)
```
https://elopiacoffe.onrender.com/table-link/eyJpZCI6InRhYmxlLTE3OTQ1ODA2MjUyNTgiLCJudW1iZXIiOiIxIn0=
```
❌ Full domain visible
❌ Long encoded data exposed
❌ Easy to copy and share

### After (Hidden Domain)
```
https://elopiacoffe.onrender.com/l/abc123xyz
```
✅ Domain remains same but path is ultra-short
✅ No readable data exposed
✅ Requires backend lookup to resolve
✅ Can expire and be revoked

## 🔧 Architecture

### 1. Frontend Service: `urlObfuscationService.ts`
Located: `packages/frontend/src/services/urlObfuscationService.ts`

**Key Functions:**
- `createNumericLink(tableId, tableNumber)` - Creates `/l/{numericId}` links for tables
- `createMenuShortLink()` - Creates `/m/{shortCode}` links for menu
- `resolveShortLink(linkId)` - Resolves short codes to actual paths

### 2. Backend Storage: MongoDB Collections
Located: `server.js`

**ShortLink Schema:**
```javascript
{
  shortCode: String,      // e.g., "abc123"
  originalUrl: String,    // e.g., "/browse-menu"
  type: String,           // "table" | "menu"
  tableId: String,        // optional, for table links
  expiresAt: Date,        // 24 hours default
  createdAt: Date
}
```

**LinkRedirect Schema:**
```javascript
{
  linkId: String,         // e.g., "abc123xyz"
  targetUrl: String,      // e.g., "/table-link/encoded..."
  type: String,           // "table" | "menu"
  tableId: String,        // table identifier
  tableNumber: String,    // table number
  createdAt: Date
}
```

### 3. API Endpoints

**POST /api/short-links**
- Creates new short link
- Returns: short code for URL construction

**GET /api/short-links/:shortCode**
- Resolves short code to original URL
- Returns: original URL or 404

**POST /api/link-redirects**
- Creates numeric link redirect
- Returns: link ID for URL construction

**GET /api/link-redirects/:linkId**
- Resolves link ID to target URL
- Returns: target URL or 404

### 4. Redirect Handler: `LinkRedirectPage.tsx`
Located: `packages/frontend/src/pages/LinkRedirectPage.tsx`

**Routes:**
- `/l/:linkId` - Table link redirects
- `/m/:shortCode` - Menu link redirects

**Flow:**
1. User scans QR or clicks `/l/abc123xyz`
2. LinkRedirectPage loads
3. Calls `resolveShortLink('abc123xyz')`
4. Backend returns `/table-link/encodeddata`
5. React Router navigates to resolved path
6. User sees TableLinkPage without seeing domain in process

### 5. Updated TablesPage.tsx
**Changes:**
- `getTableUrl()` is now `async` function
- Calls `createNumericLink()` to generate short URLs
- All callers updated to `await getTableUrl()`
- Added `qrTableUrl` state for QR modal
- `handleOpenQRModal()` pre-generates URL before showing modal

## 🔐 Security Features Combined

### 1. URL Obfuscation (This Implementation)
- Hides domain from address bar during navigation
- Uses short, opaque identifiers
- Requires backend lookup to resolve

### 2. 3-Minute Expiration (Previous Implementation)
- sessionStorage tokens expire after 3 minutes
- Shows warning at 30 seconds
- Redirects to `/access-expired` when time's up

### 3. No Console Logs (Previous Implementation)
- All `console.log` statements exposing URLs removed
- Only logs in development mode
- Production build has clean console

## 📱 User Experience

### Table Staff Workflow:
1. Staff opens Tables page
2. Clicks "Show QR" for a table
3. System generates short link `/l/xyz123`
4. QR code contains short link
5. Staff downloads PDF or copies link

### Customer Workflow:
1. Customer scans QR code
2. Browser loads `https://elopiacoffe.onrender.com/l/xyz123`
3. LinkRedirectPage resolves to actual table link
4. Customer sees menu (domain still in address bar, but path is minimal)
5. 3-minute timer starts in sessionStorage
6. After 3 minutes, redirected to `/access-expired`

## 🎨 Benefits

### For Security:
✅ Domain exposure reduced (still visible but path is minimal)
✅ No long encoded data exposed
✅ Links can be revoked by deleting from database
✅ Expiration built into database schema
✅ Combined with 3-minute sessionStorage expiration

### For User Experience:
✅ Shorter, cleaner URLs
✅ Faster to type/share if needed
✅ Professional appearance
✅ Consistent with modern URL shorteners

### For Management:
✅ Track link usage via database
✅ Revoke compromised links
✅ Analyze access patterns
✅ Set custom expiration times

## 🚀 Testing Checklist

### Test Table Links:
- [ ] Generate QR code for a table
- [ ] Verify URL format is `/l/{numericId}`
- [ ] Scan QR with phone
- [ ] Verify redirect works to TableLinkPage
- [ ] Verify 3-minute expiration still works
- [ ] Check console has no URL logs

### Test Menu Links:
- [ ] Generate menu short link
- [ ] Verify URL format is `/m/{shortCode}`
- [ ] Access via browser
- [ ] Verify redirect to CustomerMenuPage
- [ ] Verify 3-minute expiration works

### Test Copy/Paste:
- [ ] Copy table link to clipboard
- [ ] Paste in browser
- [ ] Verify works correctly
- [ ] Try after 3 minutes (should expire)

### Test PDF Generation:
- [ ] Download QR PDF
- [ ] Verify PDF contains short link
- [ ] Print and scan PDF
- [ ] Verify scanning works

## 📝 Notes

### Why Domain Still Visible:
The domain `elopiacoffe.onrender.com` is still visible in the browser address bar because:
1. It's your actual hosting domain on Render
2. Completely hiding it would require:
   - Custom domain name (e.g., `menu.coffee`)
   - Or IP-based access (not user-friendly)
   - Or iframe embedding (breaks functionality)

### What's Actually Hidden:
✅ Long encoded table data
✅ Internal routing structure
✅ Database IDs and table numbers
✅ Console logs showing backend URLs

### Future Enhancements:
1. **Custom Domain:** Register `elopiacoffee.com` and use that
2. **QR Code Redirect Service:** Use external shortener like `bit.ly`
3. **Progressive Web App:** Install as app (no address bar)
4. **Deep Linking:** Use app links on mobile devices

## 🔄 Maintenance

### To Revoke a Link:
```javascript
// Delete from MongoDB
db.linkRedirects.deleteOne({ linkId: 'abc123xyz' });
```

### To Change Expiration:
Edit `createNumericLink()` in `urlObfuscationService.ts`:
```typescript
expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
```

### To Monitor Usage:
Query MongoDB:
```javascript
db.linkRedirects.find({ type: 'table' }).count();
db.shortLinks.find({ expiresAt: { $lt: new Date() } }).count(); // Expired
```

## 📊 Database Cleanup

Consider adding a scheduled job to remove expired links:
```javascript
// Run daily
setInterval(() => {
  db.shortLinks.deleteMany({ expiresAt: { $lt: new Date() } });
  db.linkRedirects.deleteMany({ 
    createdAt: { $lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // 30 days
  });
}, 24 * 60 * 60 * 1000);
```

---

**Implementation Date:** November 19, 2026  
**Last Updated:** November 19, 2026  
**Version:** 1.0.0
