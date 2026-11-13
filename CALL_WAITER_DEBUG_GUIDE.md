# 🐛 Call Waiter Feature - Debug Guide

## Status: Enhanced Logging Added - Commit 097cda5

I've added comprehensive error handling and logging to help us debug why the call waiter feature isn't working.

---

## 🧪 Testing Steps

### Step 1: Open Table Link
1. Go to Tables page (localhost:5173/tables)
2. Click any table
3. Click "Copy Link" button
4. Open that link in a new tab or incognito window

### Step 2: Open Browser Console
Press **F12** to open Developer Tools
Go to **Console** tab

### Step 3: Click "Call Waiter" Button
Watch the console for detailed logs

---

## 📊 Expected Console Output (WORKING)

If working correctly, you should see:
```
[CALL] 📞 Starting call for table: table-1794491571733 4
[CALL] 📊 Table status: available
[CALL] 📋 Loaded assignments from localStorage: { "67e3f5a8...": [...] }
[CALL] 🔍 Assigned waiter ID: 67e3f5a8c1234567890abcde
[CALL] 📤 Sending call to API: { id: "call-1731512345678", tableId: "...", ... }
[CALL] 🌐 API URL: http://localhost:3001/api/waiter-calls
[CALL] 📝 Adding table to store
[CALL] ⏳ Sending POST request...
[CALL] 📡 Response status: 201
[CALL] ✅ Call saved successfully
[CALL] 📦 Response data: { success: true, ... }
[CALL] 🔄 Updating table status at: http://localhost:3001/api/tables/table-...
[CALL] 📡 Table update status: 200
```

---

## ❌ Common Error Patterns

### Error 1: Network Error / Failed to Fetch
**Console shows:**
```
[CALL] ❌ Exception calling waiter: TypeError: Failed to fetch
```

**Causes:**
- Backend not running on port 3001
- CORS issues
- Network connectivity problem

**Solutions:**
1. Check backend is running:
   ```powershell
   # Should show "Server running on http://localhost:3001"
   ```

2. Test API manually:
   - Open http://localhost:3001/api/waiter-calls in browser
   - Should return JSON (not error page)

3. Check if port 3001 is blocked by firewall

---

### Error 2: 404 Not Found
**Console shows:**
```
[CALL] 📡 Response status: 404
[CALL] ❌ Call API error: 404 Cannot POST /api/waiter-calls
```

**Causes:**
- Backend API route not defined
- Wrong API endpoint path

**Solutions:**
1. Check backend routes file exists
2. Verify `/api/waiter-calls` POST route is registered

---

### Error 3: 400 Bad Request / Validation Error
**Console shows:**
```
[CALL] 📡 Response status: 400
[CALL] ❌ Call API error: 400 Invalid request body
```

**Causes:**
- Backend validation rejecting request
- Missing required fields in call object

**Solutions:**
1. Check the request body in console: `[CALL] 📤 Sending call to API:`
2. Verify backend expects these fields

---

### Error 4: 429 Too Many Requests
**Console shows:**
```
[CALL] 📡 Response status: 429
[CALL] ❌ Call API error: 429 Too many requests
```

**Causes:**
- Backend rate limiting

**Solutions:**
1. Wait 1 minute and try again
2. Check backend rate limit config
3. Restart backend to reset rate limits

---

### Error 5: 500 Internal Server Error
**Console shows:**
```
[CALL] 📡 Response status: 500
[CALL] ❌ Call API error: 500 Internal server error
```

**Causes:**
- Backend crash/exception
- Database connection error
- MongoDB issue

**Solutions:**
1. Check backend console/logs for errors
2. Verify MongoDB is running
3. Check database connection string in `.env`

---

### Error 6: Button Not Clickable
**Console shows:**
Nothing (button doesn't do anything)

**Causes:**
- Table status is not 'available' or 'occupied'
- Button disabled or covered by overlay

**Solutions:**
1. Check console for: `[CALL] 📊 Table status:`
   - Must be `available` or `occupied` for button to show
2. Inspect element to verify button exists
3. Check if any CSS is hiding/disabling button

---

### Error 7: No Selected Table
**Console shows:**
```
[CALL] ❌ No selected table
```
**Alert shows:**
```
Error: No table selected. Please refresh the page.
```

**Causes:**
- Table data not loaded properly from URL
- Invalid table link format

**Solutions:**
1. Verify the table link URL is correct
2. Check the encoded table data in URL
3. Refresh page and try again

---

## 🔍 What to Send Me

When reporting the issue, send me these console logs:

### 1. Page Load Logs
Everything from when you first open the table link

### 2. Button Click Logs
All logs starting with `[CALL]` when you click "Call Waiter"

### 3. Network Tab
1. Open DevTools → **Network** tab
2. Click "Call Waiter"
3. Look for request to `/api/waiter-calls`
4. Click on it → **Headers** tab
5. Send me:
   - Request URL
   - Status Code
   - Request Headers
   - Request Payload
   - Response

### 4. Backend Logs
Check Terminal 1 (backend) for any error messages

---

## 🧰 Manual API Test

Test the API directly from browser console:

```javascript
// Test 1: Can we reach the API?
fetch('http://localhost:3001/api/waiter-calls')
  .then(r => r.json())
  .then(d => console.log('✅ API reachable:', d))
  .catch(e => console.error('❌ API error:', e));

// Test 2: Can we POST a call?
fetch('http://localhost:3001/api/waiter-calls', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    id: 'test-call-' + Date.now(),
    tableId: 'test-table',
    tableNumber: '99',
    status: 'pending',
    timestamp: new Date().toLocaleTimeString()
  })
})
.then(r => r.json())
.then(d => console.log('✅ POST works:', d))
.catch(e => console.error('❌ POST failed:', e));

// Test 3: Check localStorage
console.log('localStorage assignments:', 
  JSON.parse(localStorage.getItem('restaurant-waiter-assignments') || '{}')
);
```

---

## 🎯 Quick Checklist

Before reporting issue, verify:

- [ ] Backend running: http://localhost:3001 accessible
- [ ] Frontend running: http://localhost:5173 accessible
- [ ] Browser console open (F12)
- [ ] localStorage cleared (if testing fresh)
- [ ] Table link URL is valid (contains encoded table data)
- [ ] "Call Waiter" button is visible on page
- [ ] Clicked button and saw console logs
- [ ] Checked Network tab for `/api/waiter-calls` request
- [ ] Checked backend Terminal for errors

---

## 📱 Current Setup

**Servers:**
- Frontend: http://localhost:5173 (Terminal 8)
- Backend: http://localhost:3001 (Terminal 1)

**Code:**
- Commit: `097cda5`
- Enhanced logging added
- Error alerts enabled
- All network calls logged

**Files Modified:**
- `TableLinkPage.tsx` - Added comprehensive error handling

---

## 🚀 Next Steps

1. **Hard refresh**: Ctrl + Shift + R
2. **Open table link** in incognito/new tab
3. **Open console** (F12)
4. **Click "Call Waiter"**
5. **Copy all console logs**
6. **Send me the logs** - I'll identify the exact issue!

The enhanced logging will tell us exactly where it's failing. 🎯
