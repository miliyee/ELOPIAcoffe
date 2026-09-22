# Table Status Update Fix

## Problem
When a waiter accepts a call, the table status in TablesPage was NOT changing from "🔴 CALL PENDING" to "✅ CALL ACCEPTED".

## Root Cause Analysis

### Issue 1: completeCall() Was Resetting Table
In `WaiterPage.tsx`, the `handleAcceptCall` function was:
```javascript
acceptCall(callId, waiterId);           // Sets table.status = 'call-accepted'
useTableStore.getState().completeCall(callId); // Sets table.status = 'available' ← UNDOING THE ABOVE
```

When `completeCall()` was called immediately after `acceptCall()`, it reset the table status back to 'available', defeating the entire purpose.

### Issue 2: Tables Not in Store
When a call was created via TableLinkPage (guest QR scan), the table wasn't being added to the frontend store. The store only had tables created via `callWaiter()`. So even if the status was updated, the table didn't exist in TablesPage.

## Solution

### Change 1: Remove completeCall() from handleAcceptCall
**File:** `packages/frontend/src/pages/WaiterPage.tsx`

**Before:**
```javascript
const handleAcceptCall = (callId: string) => {
  // ... duplicate table update logic ...
  acceptCall(callId, waiterId);
  useTableStore.getState().completeCall(callId);  // ← REMOVED
  navigate('/menu');
};
```

**After:**
```javascript
const handleAcceptCall = (callId: string) => {
  // AGGRESSIVE FIX: Ensure table exists in store before accepting
  const state = useTableStore.getState();
  const call = state.waiterCalls.find(c => c.id === callId);
  
  if (call) {
    const existingTable = state.tables.find(t => t.id === call.tableId);
    
    if (!existingTable) {
      // Create table if it doesn't exist
      console.log('[WaiterPage] ⚠️ Table not in store, creating:', call.tableId);
      state.addTable({
        id: call.tableId,
        number: call.tableNumber,
        status: 'call-pending',
        callTime: call.timestamp,
      });
    }
  }
  
  // Accept the call - this updates table status to 'call-accepted'
  acceptCall(callId, waiterId);
  console.log('[WaiterPage] ✅ TABLE STATUS → call-accepted, CALL STATUS → accepted');
  
  navigate('/menu');
};
```

### Change 2: Add Table API Update in Store
**File:** `packages/frontend/src/store/tableStore.ts`

Enhanced the `acceptCall()` function to also update the table status in the API:

```javascript
acceptCall: (callId: string, waiterId?: string) =>
  set((state) => {
    const call = state.waiterCalls.find((c) => c.id === callId);
    if (!call) return state;

    const acceptedTime = new Date().toLocaleTimeString();

    const newState = {
      waiterCalls: state.waiterCalls.map((c) =>
        c.id === callId 
          ? { ...c, status: 'accepted', acceptedAt: acceptedTime, assignedWaiterId: waiterId || c.assignedWaiterId } 
          : c
      ),
      tables: state.tables.map((t) =>
        t.id === call.tableId
          ? { ...t, status: 'call-accepted', acceptedTime: acceptedTime }
          : t
      ),
    };
    storage.setItem('restaurant-tables', JSON.stringify(newState));
    
    // Update call in API
    fetch(`http://localhost:3001/api/waiter-calls/${callId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'accepted', acceptedAt: acceptedTime }),
    }).then(...);
    
    // ← NEW: Also update table status in API
    console.log('[STORE] 🔴 IMMEDIATELY UPDATING TABLE IN API:', call.tableId);
    fetch(`http://localhost:3001/api/tables/${call.tableId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'call-accepted', acceptedTime: acceptedTime }),
    }).then(...);
    
    return newState;
  }),
```

## How It Works Now

### Flow When Waiter Accepts Call:
1. Waiter clicks "Accept" button on a pending call
2. `handleAcceptCall()` executes:
   - Checks if table exists in store - if not, creates it
   - Calls `acceptCall()` function
3. `acceptCall()` updates:
   - Call status: `'pending'` → `'accepted'` (store + API)
   - Table status: `'call-pending'` → `'call-accepted'` (store + API + localStorage)
4. WaiterPage filters calls by `status === 'pending'`:
   - Call disappears from pending list automatically
5. TablesPage displays tables from store:
   - Table now shows status `'call-accepted'` with label "✅ CALL ACCEPTED"
   - Shows acceptance timestamp

### Key Insights:
- The pending calls list is filtered by `status === 'pending'`
- When a call is accepted, its status changes to `'accepted'`, so it naturally disappears
- No need to explicitly remove the call from the list
- The table status update is persistent (stored locally + API + localStorage)

## What Users See
**After Waiter Accepts Call:**
- ✅ Call removed from "Incoming Calls" list in WaiterPage
- ✅ Table status changes from "🔴 CALL PENDING" to "✅ CALL ACCEPTED" in TablesPage
- ✅ Timestamp shows when waiter accepted the call
- ✅ Changes persist across page refreshes

## Testing
1. Guest: Scan QR code → Navigate to table link → Click "Call Waiter"
2. Waiter: Sees call in pending list
3. Waiter: Clicks "Accept" button
4. Admin: Navigate to Tables section
5. **Expected:** Table status shows "✅ CALL ACCEPTED" immediately

## Files Modified
- `packages/frontend/src/pages/WaiterPage.tsx` (handleAcceptCall function)
- `packages/frontend/src/store/tableStore.ts` (acceptCall function)
