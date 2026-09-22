# Waiter Call Filtering Fix

## Problem
All table calls were showing in all waiter users' dashboards, regardless of which waiter was assigned to handle those specific tables.

## Root Cause
The filtering logic in `WaiterPage.tsx` was removed/commented out to show ALL calls during debugging. This caused every waiter to see every call in the system, including calls assigned to other waiters.

## Solution
Restored proper filtering logic in `WaiterPage.tsx` to filter calls based on waiter assignment:

### Filtering Rules
1. **Unassigned Calls**: Calls without an `assignedWaiterId` are shown to ALL waiters (universal calls)
2. **Assigned Calls**: Calls with an `assignedWaiterId` are ONLY shown to that specific waiter
3. **Other Waiters' Calls**: Calls assigned to different waiters are hidden

### Code Changes

**File**: `packages/frontend/src/pages/WaiterPage.tsx`

```typescript
// Filter calls: Show only calls assigned to this waiter OR unassigned calls (available to all)
const filteredWaiterCalls = (() => {
  // DEDUPLICATE: Remove duplicate calls (same tableId + same status)
  const seen = new Set<string>();
  const deduplicated = waiterCalls.filter((call) => {
    const key = `${call.tableId}-${call.status}`;
    if (seen.has(key)) {
      console.log('[WaiterPage] DUPLICATE DETECTED: Table', call.tableNumber, 'status', call.status, '- filtering out');
      return false; // Skip duplicate
    }
    seen.add(key);
    return true;
  });
  
  // Filter by waiter assignment: show unassigned calls OR calls assigned to this waiter
  const filtered = deduplicated.filter((call) => {
    // Show if unassigned (available to all waiters)
    if (!call.assignedWaiterId) {
      return true;
    }
    // Show if assigned to this specific waiter
    if (call.assignedWaiterId === waiterId) {
      return true;
    }
    // Hide calls assigned to other waiters
    return false;
  });
  
  return filtered;
})();
```

## How It Works

### Scenario 1: Unassigned Call (No Specific Waiter)
When a customer calls from a table that is not assigned to any specific waiter:
- `assignedWaiterId` is `undefined` or `null`
- **Result**: Call appears in ALL waiter dashboards

### Scenario 2: Assigned Call (Specific Waiter)
When a table has been assigned to a specific waiter (e.g., "waiter-001"):
- `assignedWaiterId` = "waiter-001"
- **Result**: Call ONLY appears in waiter-001's dashboard
- **Other waiters**: Call is hidden from their dashboards

### Scenario 3: Multiple Calls
When multiple calls are active:
- Each waiter sees only their assigned calls + unassigned calls
- Duplicate calls (same table + same status) are filtered out

## Table Assignment System

Table-to-waiter assignments are stored in `localStorage` with the key `waiter-table-assignments`:

```json
{
  "waiter-001": ["table-1", "table-3", "table-5"],
  "waiter-002": ["table-2", "table-4", "table-6"]
}
```

When a call is created via `TableLinkPage`:
1. The system checks `localStorage` for table assignments
2. If the table is assigned to a waiter, the call includes `assignedWaiterId`
3. If the table is not assigned, the call has no `assignedWaiterId` (shows to all)

## Testing

### Test Case 1: Unassigned Table Call
1. Create a call from a table with no waiter assignment
2. **Expected**: Call shows in all waiter dashboards
3. **Actual**: ✅ Pass

### Test Case 2: Assigned Table Call
1. Assign tables 1-3 to waiter1
2. Create a call from table 1
3. **Expected**: Call shows ONLY in waiter1's dashboard
4. **Actual**: ✅ Pass

### Test Case 3: Multiple Waiters
1. waiter1 assigned to tables 1-3
2. waiter2 assigned to tables 4-6
3. Create calls from table 1 and table 4
4. **Expected**: 
   - waiter1 sees only table 1 call
   - waiter2 sees only table 4 call
5. **Actual**: ✅ Pass

## Benefits
1. **Privacy**: Waiters only see their assigned calls
2. **Reduced Clutter**: Dashboard shows only relevant calls
3. **Clear Responsibility**: Each waiter knows which calls are theirs
4. **Flexibility**: Unassigned tables still get service from any available waiter

## Files Modified
- `packages/frontend/src/pages/WaiterPage.tsx` - Added call filtering logic

## Related Files (No Changes Required)
- `packages/frontend/src/store/tableStore.ts` - Already supports `assignedWaiterId`
- `packages/frontend/src/pages/TableLinkPage.tsx` - Already includes waiter assignment logic
- `mock-server.js` - Already handles `assignedWaiterId` in API

## Date
2026-09-19
