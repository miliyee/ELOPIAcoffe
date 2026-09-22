# How to Test Table Status Update After Accept Call

## Prerequisites
- Both servers running (mock server on localhost:3001, frontend on localhost:5173)
- Browser console open (F12)

## Test Steps

### Step 1: Create a Call
1. Navigate to **TablesPage** (Tables tab in bottom navigation)
2. Find Table 1 or Table 2
3. Click the "Call" button (red button)
4. You should see the table status change to YELLOW "🔴 CALL PENDING"

**Expected Console Logs:**
```
[handleCallWaiter] Table: table-xxx
[handleCallWaiter] Assigned waiter for table table-xxx : waiter-id
[STORE] callWaiter updating table to call-pending
```

---

### Step 2: Navigate to WaiterPage and Accept Call
1. Navigate to **WaiterPage** (Waiter tab in bottom navigation)
2. You should see the pending call in "Pending Calls" section
3. Click the "Accept" button (green button with checkmark)

**Expected Console Logs (THIS IS CRITICAL):**
```
[WaiterPage] ✅ ACCEPT BUTTON CLICKED FOR CALL: call-xxx
[WaiterPage] 🔍 Looking for table in store: table-xxx
[WaiterPage] 🔍 Table found? YES
[WaiterPage] 📞 Calling acceptCall...
[STORE] 🔍 acceptCall: call.tableId = table-xxx
[STORE] 🔍 acceptCall: current tables: [... list of tables with their statuses ...]
[STORE] ✅ UPDATING TABLE: table-xxx status: call-pending → call-accepted
[STORE] 🔍 NEW STATE tables: [... should show table-xxx with status: call-accepted ...]
[STORE] 🔴 IMMEDIATELY UPDATING CALL IN API: call-xxx
[STORE] 🔴 IMMEDIATELY UPDATING TABLE IN API: table-xxx
[WaiterPage] ✅ TABLE STATUS → call-accepted, CALL STATUS → accepted
[WaiterPage] ✅ Call removed from pending list via UI filter
[WaiterPage] 🔍 VERIFICATION - Updated table status: call-accepted
[STORE] 🛡️ PROTECTING accepted call from API override: call-xxx (appears when polling syncs)
[STORE] 🟢 CALL UPDATED IN API: call-xxx
[STORE] 🟢 TABLE UPDATED IN API: table-xxx
```

---

### Step 3: Verify Table Status Changed
1. Navigate back to **TablesPage**
2. Check Table 1 or Table 2
3. **Expected Result:** Table should show PURPLE "✓ CALL ACCEPTED" (not YELLOW anymore)
4. Status label should say "✓ Call Accepted" (not "📞 Call Pending")

**Acceptance Criteria:**
- ✅ Call disappears from WaiterPage pending list
- ✅ Table color changes from YELLOW to PURPLE
- ✅ Table status shows "Call Accepted" instead of "Call Pending"
- ✅ TOTAL count shows 0 pending calls
- ✅ All console logs appear as expected

---

## If It's Not Working

### Check These Logs First:

1. **If you see:** `[WaiterPage] ✅ ACCEPT BUTTON CLICKED FOR CALL: ...` but nothing after
   - Problem: handleAcceptCall might not be calling acceptCall properly
   - Check: Is the acceptCall function imported correctly?

2. **If you see:** `[WaiterPage] 🔍 Table found? NO`
   - Problem: Table is not in the store
   - Reason: Call was created via API but table wasn't added to store
   - Fix: Ensure TableLinkPage or TablesPage adds table to store when creating call

3. **If you see:** `[STORE] ❌ acceptCall: Call not found: call-xxx`
   - Problem: The call ID doesn't exist
   - Reason: Polling sync might have cleared it or it never existed
   - Check: Look for sync logs

4. **If you see:** `[STORE] ✅ UPDATING TABLE: ...` but table still shows YELLOW
   - Problem: TablesPage not re-rendering with new table status
   - Reason: Store subscription might not be working
   - Fix: Refresh TablesPage

5. **If you see:** `[STORE] 🛡️ PROTECTING accepted call from API override` but table reverts to YELLOW
   - Problem: Sync is happening but protection isn't working
   - Reason: New calls might be overwriting old ones
   - Fix: Check the merged array in syncWaiterCallsFromAPI

---

## Database State Check

Open browser console and run:

```javascript
// Check what's in the store
const state = window.getComputedStyle; // Zustand store
console.log('Tables:', state);
```

Or check localStorage:
```javascript
const data = JSON.parse(localStorage.getItem('restaurant-tables'));
console.log('LocalStorage data:', data);
```

---

## Mock Server Logs

Watch the terminal running `node mock-server.js` for these API calls:

```
PUT /api/waiter-calls/{callId}
[WAITER-CALL-PUT] Updating call with: { status: 'accepted', acceptedAt: '...' }
✅ Call updated

PUT /api/tables/{tableId}
[TABLE-PUT] Updating table with: { status: 'call-accepted', acceptedTime: '...' }
✅ Updated table
```

If you don't see these PUT requests, the frontend isn't making the API calls.

---

## Nuclear Option: Force Test

If none of the above works, manually trigger the action:

```javascript
// In browser console while on WaiterPage:
const store = window._store; // Access store if exposed
const call = store.waiterCalls[0]; // Get first call
if (call) {
  store.acceptCall(call.id, 'waiter-1');
  console.log('Manually triggered acceptCall');
}
```

Then check console logs and TablesPage result.
