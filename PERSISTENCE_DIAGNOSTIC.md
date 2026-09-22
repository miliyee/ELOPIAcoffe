# localStorage Persistence - Advanced Diagnostic

## CRITICAL: Enhanced Logging is Now Active! 🔍

The system now has detailed console logging to help diagnose the persistence issue. When you create a table, you should see messages like:

```
[Storage] setItem("table-store"): saving 156 bytes
[TableStore] addTable called with: {id: "table-...", number: "5", ...}
[TableStore] New state after addTable: {tables: [{...}], waiterCalls: []}
[TablesPage] ========== TABLES CHANGED ==========
[TablesPage] Tables count: 1
[TablesPage] Tables data: [{...}]
[TablesPage] localStorage content: {"state":{"tables":[...],"waiterCalls":[]},"version":0}
```

---

## Step-by-Step Diagnostic

### Step 1: Open DevTools Console
1. Press **F12**
2. Click on the **Console** tab
3. Clear existing logs (optional)

### Step 2: Create a Table
1. Make sure you're on http://localhost:5173/tables
2. Click "+ Add Table"
3. Enter number "5"
4. Click "Create"

### Step 3: Watch Console Output
**You should see MULTIPLE console messages:**

```
✅ SHOULD SEE:
[handleCreateTable] Form validation...
[handleCreateTable] Creating table: {id: "table-1692...", number: "5", status: "available"}
[handleCreateTable] Calling addTableToStore...
[handleCreateTable] addTableToStore called, checking tables now...
[handleCreateTable] Current tables in store: [{...}]
[Storage] setItem("table-store"): saving XXX bytes
[TableStore] addTable called with: {...}
[TableStore] New state after addTable: {tables: [{...}]}
[TablesPage] ========== TABLES CHANGED ==========
[TablesPage] Tables count: 1
[TablesPage] Tables data: [{...}]
```

### Step 4: Hard Refresh
1. Press **Ctrl+Shift+R** (hard refresh)
2. Check console again

**You should see:**
```
[Storage] getItem("table-store"): eyJ...
[TableStore] ✅ Rehydrated successfully! Tables: 1
[TablesPage] ========== TABLES CHANGED ==========
[TablesPage] Tables count: 1
[TablesPage] Tables data: [{...}]
```

### Step 5: Run Diagnostic Script
1. Copy all code from `DEBUG_SCRIPT.js`
2. Paste into browser console
3. Press Enter
4. Read the diagnostic output

---

## What Each Log Message Means

| Message | Meaning |
|---------|---------|
| `[Storage] setItem(...)` | Data being WRITTEN to localStorage ✅ |
| `[TableStore] addTable called` | Store action triggered ✅ |
| `[TableStore] ✅ Rehydrated successfully` | Data RESTORED from localStorage after page load ✅ |
| `[TablesPage] Tables count: 1` | Component sees the table ✅ |
| `[Storage] Error...` | localStorage write failed ❌ |
| `[TableStore] Rehydration ERROR` | localStorage read failed ❌ |

---

## Expected vs Actual Behavior

### ✅ WORKING (What Should Happen)
```
1. Create table → Console shows "[TableStore] addTable called"
2. Table appears in grid
3. Console shows "[Storage] setItem" with bytes being saved
4. Hard refresh (Ctrl+Shift+R)
5. Console shows "[TableStore] ✅ Rehydrated successfully! Tables: 1"
6. Table still visible ✅
```

### ❌ NOT WORKING (Current Behavior)
```
1. Create table → ??? (what does console show?)
2. Table appears BUT disappears after refresh
3. No "[Storage] setItem" message
4. After refresh: No rehydration message
5. Table gone ❌
```

---

## Common Issues & Solutions

### Issue 1: Console is Empty
**Problem:** No log messages showing up

**Solutions:**
1. Make sure console is open BEFORE creating table
2. Make sure it's the "Console" tab (not Network, Elements, etc.)
3. Refresh page (F5) to reset
4. Create table again

---

### Issue 2: "[Storage] setItem" Not Showing
**Problem:** Data not being saved to localStorage

**Possible Causes:**
- localStorage is disabled in browser
- Running in private/incognito mode
- Browser storage quota exceeded
- Storage permission denied

**Solutions:**
1. Check if in incognito mode - switch to normal mode
2. Try running diagnostic script:
   ```javascript
   localStorage.setItem('test', 'works');
   console.log(localStorage.getItem('test'));  // Should show: "works"
   ```

---

### Issue 3: "Rehydrated successfully! Tables: 0"
**Problem:** Data was saved but not retrieved (count is 0)

**Possible Causes:**
- localStorage key got deleted
- Data format is wrong
- Zustand state mismatch

**Solutions:**
1. Check if table-store exists:
   ```javascript
   console.log('table-store exists:', localStorage.getItem('table-store') !== null);
   ```
2. Check localStorage content:
   ```javascript
   console.log(JSON.parse(localStorage.getItem('table-store')));
   ```

---

### Issue 4: "Rehydration ERROR"
**Problem:** Error occurred during rehydration

**Solutions:**
1. Check error message in console - copy it
2. Try to manually clear localStorage:
   ```javascript
   localStorage.removeItem('table-store');
   location.reload();
   ```
3. Create table again fresh

---

## Advanced Debugging

### Check All localStorage Keys
```javascript
console.log('All localStorage keys:');
for (let i = 0; i < localStorage.length; i++) {
  const key = localStorage.key(i);
  const value = localStorage.getItem(key);
  console.log(`${key}: ${value.substring(0, 50)}...`);
}
```

### Check Exact localStorage Content
```javascript
const data = JSON.parse(localStorage.getItem('table-store'));
console.log('Complete localStorage data:');
console.log(JSON.stringify(data, null, 2));
```

### Test Manual localStorage Write
```javascript
const testData = {
  state: { tables: [{id: 'test', number: '99', status: 'available'}], waiterCalls: [] },
  version: 0
};
localStorage.setItem('table-store', JSON.stringify(testData));
console.log('Manual write successful');

// Now refresh page - table should appear
```

---

## What to Report If Still Not Working

Please provide:

1. **Console Output** - Screenshot or copy of ALL messages after creating table
2. **localStorage Content** - Output of:
   ```javascript
   console.log(localStorage.getItem('table-store'));
   ```
3. **Diagnostic Script Results** - Run DEBUG_SCRIPT.js and copy output
4. **Browser Info** - Browser name and version
5. **Error Messages** - Any red text in console

---

## Summary

If you see these messages in order, persistence is working:

✅ `[handleCreateTable] Creating table: ...`  
✅ `[Storage] setItem("table-store"): saving XXX bytes`  
✅ `[TableStore] addTable called with: ...`  
✅ Hard refresh: `[TableStore] ✅ Rehydrated successfully! Tables: 1`  
✅ Table still visible after refresh

If any of these is missing, report what you see in the console.

---

**Updated:** August 24, 2026  
**Status:** Enhanced logging active - please test and report console output
