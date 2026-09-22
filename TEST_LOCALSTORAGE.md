# Testing localStorage Persistence

## Quick Test Steps

1. **Open Browser DevTools (F12)**
   - Click on "Console" tab
   - You should see logs like:
     - `[TableStore] Rehydrated from localStorage: {...}`
     - `[TablesPage] Tables loaded: [...]`
     - `[TablesPage] Current localStorage: {...}`

2. **Check localStorage Contents**
   - Click on "Application" tab
   - Go to "Storage" → "localStorage"
   - Look for key: `table-store`
   - Value should be a JSON object with `state` containing tables

3. **Create Tables**
   - Navigate to http://localhost:5173/tables
   - Click "+ Add Table"
   - Enter table number (e.g., "5")
   - Click Create

4. **Check localStorage Updated**
   - In DevTools, refresh the localStorage view
   - The `table-store` key should have the new table in its `state.tables` array

5. **Hard Refresh Test**
   - Hard refresh: Ctrl+Shift+R
   - Check Console - you should see: `[TableStore] Rehydrated from localStorage: {...}` with tables
   - Tables should still be displayed

6. **Clear Data Test (if needed)**
   - In Console, type: `localStorage.removeItem('table-store')`
   - Page refresh - tables should be gone (reset to empty)
   - Type: `localStorage.clear()` to clear all localStorage

## Expected Console Output

```
[TableStore] Adding table: {id: "table-1692864000000", number: "5", status: "available"}
[TableStore] Rehydrated from localStorage: {state: {tables: [{...}], waiterCalls: []}}
[TablesPage] Tables loaded: [{id: "table-1692864000000", number: "5", status: "available"}]
[TablesPage] Current localStorage: {"state":{"tables":[...]},"version":0}
```

## If Tables Disappear After Refresh

1. Check if localStorage is enabled:
   - DevTools → Application → Storage → localStorage
   - If empty or greyed out, localStorage may be disabled

2. Check Zustand rehydration error:
   - Console should NOT show: `[TableStore] Rehydration error: ...`
   - If error appears, report the exact error message

3. Verify Zustand version:
   - npm list zustand
   - Should be: zustand@4.4.1

4. Check browser console for any errors:
   - Look for red error messages
   - Check if any network errors (API unreachable)

## Manual localStorage Test (Alternative)

In browser console, run:

```javascript
// Test 1: Write to localStorage
localStorage.setItem('test', 'hello');
console.log('Write successful');

// Test 2: Read from localStorage
const value = localStorage.getItem('test');
console.log('Read value:', value);

// Test 3: Check table-store
const tableStore = localStorage.getItem('table-store');
console.log('Table store:', tableStore);

// Test 4: Parse and inspect
if (tableStore) {
  const parsed = JSON.parse(tableStore);
  console.log('Parsed state:', parsed);
  console.log('Number of tables:', parsed.state.tables.length);
}
```

## Troubleshooting Checklist

- [ ] localStorage is not disabled in browser
- [ ] No privacy/incognito mode blocking localStorage
- [ ] Zustand version is 4.4.1
- [ ] persist middleware is properly configured
- [ ] Storage name is 'table-store'
- [ ] No console errors on page load
- [ ] Rehydration message appears in console
- [ ] localStorage key 'table-store' exists in DevTools

## Additional Info

- localStorage limit: ~5-10MB per domain
- Data format: JSON string with Zustand wrapper
- Rehydration happens automatically on store initialization
- Changes persist immediately after state updates
