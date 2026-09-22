# Debug Waiter Calls - Console Logging Guide

## How to Debug the Waiter Assignment System

### Step 1: Open Browser Console
1. Press **F12** to open Developer Tools
2. Click **Console** tab
3. Keep this open while testing

### Step 2: Assign Table to Waiter

**In Tables Page:**

```
[Save Assignment] Saving assignments for waiter: waiter-001
[Save Assignment] Tables to assign: ["table-123", "table-456"]
[Save Assignment] Assigning table table-123 to waiter waiter-001
[Save Assignment] Assigning table table-456 to waiter waiter-001
[Save Assignment] Modal closed
```

**What to verify:**
- ✅ Waiter ID appears (e.g., "waiter-001")
- ✅ Table IDs appear in array format
- ✅ Each table logged as being assigned
- ✅ Modal closes message appears

### Step 3: Make a Call from Table

**In Tables Page - Call Button Click:**

```
[handleCallWaiter] Table: table-123
[handleCallWaiter] Table data: {
  id: "table-123",
  number: "1",
  status: "available",
  assignedWaiterId: "waiter-001"
}
[handleCallWaiter] Assigned waiter ID: waiter-001
[handleCallWaiter] Creating call for waiter: waiter-001 Table: table-123
```

**What to verify:**
- ✅ Table ID matches the table you clicked
- ✅ `assignedWaiterId` shows waiter ID (NOT undefined)
- ✅ Call creation message appears

**If you see `assignedWaiterId: undefined`:**
- ❌ Assignment didn't save to store
- ❌ Table doesn't have waiter link
- **Solution:** Go back and reassign the table

### Step 4: Check WaiterPage

**In Waiter Page:**

After call is made, login as the waiter and check console:

```
[WaiterPage] Current user: waiter-001
[WaiterPage] Assigned tables for waiter: ["table-123", "table-456"]
[WaiterPage] All waiter calls: [
  {
    id: "call-1724099400000",
    tableId: "table-123",
    tableNumber: "1",
    assignedWaiterId: "waiter-001",
    status: "pending"
  }
]
[WaiterPage] Filtered calls for this waiter: [
  {
    id: "call-1724099400000",
    tableId: "table-123",
    tableNumber: "1",
    assignedWaiterId: "waiter-001",
    status: "pending"
  }
]
```

**What to verify:**
- ✅ Assigned tables array is NOT empty
- ✅ "All waiter calls" includes your call
- ✅ "Filtered calls" includes your call (same count)

---

## Common Issues & What to Look For

### Issue 1: "No incoming calls" on Waiter Page

**Console will show:**
```
[WaiterPage] Assigned tables: []  // ❌ EMPTY!
[WaiterPage] Filtered calls: []
```

**Causes:**
1. No tables assigned to this waiter
2. Waiter ID mismatch (different ID format)
3. Assignment not saved to store

**Fix:**
1. Go to Tables section
2. Scroll to Waiters
3. Click this waiter
4. Assign at least one table
5. Click "Save Assignment"
6. Check console shows assignment logs
7. Return to Waiter page and refresh

---

### Issue 2: Assignment Not Saving

**Console during assignment:**
```
[Save Assignment] Waiter: waiter-001
[Save Assignment] Tables: []  // ❌ EMPTY!
```

**Causes:**
1. No tables selected in modal
2. Click didn't register
3. Modal closed without saving

**Fix:**
1. Open waiter modal again
2. Verify tables are NOT highlighted in green
3. Click table number to select (should turn green)
4. Click "Save Assignment" button
5. Watch console for log messages

---

### Issue 3: Call Created But Not Received by Waiter

**Console shows call created:**
```
[handleCallWaiter] Creating call for waiter: waiter-001
```

**But waiter doesn't see it:**
```
[WaiterPage] Filtered calls: []  // ❌ No calls!
```

**Likely causes:**
1. Different waiter IDs (e.g., "1" vs "waiter-1")
2. Call `assignedWaiterId` doesn't match waiter ID
3. Waiter checking different user ID

**Fix:**
1. Check both console logs show same waiter ID
2. Verify table's `assignedWaiterId` matches
3. Verify logged-in waiter's user ID matches

---

## Full Debugging Checklist

```
Waiter Assignment System Debug Checklist:

□ Step 1: Create Waiter
  □ Waiter account exists in system
  □ Visible in Tables → Waiters section
  □ Can login with waiter role

□ Step 2: Assign Table
  □ Click waiter name
  □ Modal opens
  □ Select table (turns green)
  □ Click "Save Assignment"
  □ Console shows assignment logs
  □ Waiter shows "Tables Assigned: X"

□ Step 3: Make Call
  □ Go to Tables section
  □ Click a table
  □ Click "📞 Call Waiter" button
  □ Console shows `assignedWaiterId: [waiter-id]`
  □ Call confirmation message appears

□ Step 4: Check Waiter Page
  □ Login as assigned waiter
  □ Go to Waiter page
  □ "Incoming Calls" section shows call
  □ Table number matches
  □ Status shows "pending"

□ Step 5: Accept Call
  □ Click "✓ Accept Call"
  □ Call moves to "Accepted Calls"
  □ Table shows "Call Accepted" status

□ Step 6: Complete Order
  □ Click "✓ Order Complete"
  □ Table resets to "Available"
  □ Call is removed from waiter page
```

---

## Console Log Reference

### Tables Page - Assignment Logs
```typescript
[Save Assignment] Saving assignments for waiter: {waiterId}
[Save Assignment] Tables to assign: {[tableIds]}
[Save Assignment] Assigning table {tableId} to waiter {waiterId}
[Save Assignment] Modal closed
```

### Tables Page - Call Logs
```typescript
[handleCallWaiter] Table: {tableId}
[handleCallWaiter] Table data: {tableObject}
[handleCallWaiter] Assigned waiter ID: {waiterId}
[handleCallWaiter] Creating call for waiter: {waiterId} Table: {tableId}
```

### Waiter Page - Filter Logs (if added)
```typescript
[WaiterPage] Current user: {userId}
[WaiterPage] Assigned tables: {[tableIds]}
[WaiterPage] Filtered calls: {[callObjects]}
```

---

## Step-by-Step Testing

### Test 1: Complete Workflow with Console Watching

1. **Open Console (F12)**
2. **Go to Tables page**
3. **Assign Table:**
   - Click Waiter
   - Select Table 1
   - Click "Save Assignment"
   - ✅ Watch console for logs
4. **Make Call:**
   - Click Table 1
   - Click "📞 Call Waiter"
   - ✅ Verify `assignedWaiterId` is NOT undefined
5. **Check Waiter Page:**
   - Logout
   - Login as that waiter
   - ✅ Should see incoming call
6. **Accept:**
   - Click "✓ Accept Call"
   - ✅ Call accepted
7. **Complete:**
   - Click "✓ Order Complete"
   - ✅ Table resets

### Test 2: Wrong Waiter Check

1. **Create 2 tables, assign to Waiter A**
2. **Login as Waiter B**
3. **Make call from Table 1**
4. **Check Waiter B page:**
   - ✅ Should NOT see call
5. **Login as Waiter A:**
   - ✅ SHOULD see call

---

## How to Share Debug Info

If having issues, provide this info:

1. **Console output when assigning table**
2. **Console output when making call**
3. **Console output on waiter page**
4. **Waiter ID and table ID**
5. **Login credentials for the waiter**

Example:
```
Assigning Table 5 to Waiter Ahmed Hassan (ID: waiter-001)
Making call from Table 5
Checking as Ahmed Hassan...
Expected: See call in "Incoming Calls"
Actual: No calls showing

[Console logs:]
[Save Assignment] Waiter: waiter-001
[handleCallWaiter] assignedWaiterId: waiter-001
```

---

## Tips

✅ **Clear localStorage to reset:**
```javascript
// In console:
localStorage.clear()
```

✅ **Refresh page after changing**
```
F5 or Ctrl+R
```

✅ **Check Network tab if API calls fail:**
- F12 → Network tab
- Make a call
- Look for `/api/waiter-calls` POST request
- Check if it returns 200 status

✅ **Verify store state:**
```javascript
// In console (if exposed):
useTableStore.getState().tables
useTableStore.getState().waiterCalls
```
