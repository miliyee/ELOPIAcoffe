# Waiter Call Filtering Fix - Complete ✅

## Problem
Calls were showing on **all waiter dashboards** regardless of which waiter they were assigned to. This meant:
- Waiter A could see calls assigned to Waiter B
- Multiple waiters would respond to the same call
- No proper call routing based on assignments

## Root Cause Analysis

### Issue 1: localStorage Not Read
**File**: `WaiterPage.tsx` line 147  
**Problem**: `const saved = null /* REMOVED: Use API only */;`  
**Impact**: Assignments were never loaded, so no filtering happened

### Issue 2: Hardcoded Localhost URLs  
**File**: `WaiterPage.tsx` lines 82, 371, 377  
**Problem**: All API calls hardcoded to `http://localhost:3001`  
**Impact**: Production deployment couldn't connect to backend

### Issue 3: Incorrect Filter Logic
**File**: `WaiterPage.tsx` lines 169-171  
**Problem**: Only checked if table was assigned to waiter, not if CALL was assigned to waiter  
**Impact**: All calls for assigned tables showed, even if call was assigned to different waiter

## The Fix

### 1. Restored localStorage Read
```typescript
// Before
const saved = null /* REMOVED: Use API only */;

// After  
const saved = localStorage.getItem('restaurant-waiter-assignments');
```

### 2. Added Environment Detection
```typescript
const isLocalhost = window.location.hostname === 'localhost' || 
                    window.location.hostname === '127.0.0.1';
const apiUrl = isLocalhost 
  ? 'http://localhost:3001/api/waiter-calls'
  : 'https://elopiacoffe.onrender.com/api/waiter-calls';
```

Applied to:
- `GET /api/waiter-calls` (polling for new calls)
- `PUT /api/waiter-calls/:id` (accepting calls)
- `PUT /api/tables/:id` (updating table status)

### 3. Fixed Filter Logic
```typescript
// Before: Only checked table assignment
const filteredWaiterCalls = waiterCalls.filter((call) => {
  const isMyTable = assignedTableIds.includes(call.tableId);
  const isPending = call.status === 'pending';
  return isMyTable && isPending;
});

// After: Checks BOTH table AND call assignment
const filteredWaiterCalls = waiterCalls.filter((call) => {
  const isPending = call.status === 'pending';
  const isMyTable = assignedTableIds.includes(call.tableId);
  const isUnassignedCall = !call.assignedWaiterId;
  const isAssignedToMe = call.assignedWaiterId === waiterId;
  const shouldShow = isPending && isMyTable && (isUnassignedCall || isAssignedToMe);
  return shouldShow;
});
```

## Filtering Logic Explained

A call will show on a waiter's dashboard if **ALL** of these are true:

1. ✅ **Status is pending**: `call.status === 'pending'`
2. ✅ **Table is assigned to me**: `assignedTableIds.includes(call.tableId)`
3. ✅ **Call routing**:
   - **EITHER** call has no assigned waiter (shows to all): `!call.assignedWaiterId`
   - **OR** call is explicitly assigned to me: `call.assignedWaiterId === waiterId`

### Examples

#### Scenario 1: Unassigned Call
```json
{
  "id": "call-123",
  "tableId": "table-456",
  "assignedWaiterId": null
}
```
**Result**: Shows to **all waiters** who have `table-456` assigned

#### Scenario 2: Call Assigned to Waiter A
```json
{
  "id": "call-789",
  "tableId": "table-456", 
  "assignedWaiterId": "waiter-A-id"
}
```
**Result**: Shows **ONLY** to Waiter A (if they have `table-456` assigned)

#### Scenario 3: Call for Unassigned Table
```json
{
  "id": "call-999",
  "tableId": "table-unassigned",
  "assignedWaiterId": null
}
```
**Result**: Shows to **no one** (table not assigned to any waiter)

## Debug Logging

Enhanced console logging to diagnose filtering issues:

```javascript
[WAITER] 📋 All assignments: { "waiter-A": ["table-1"], "waiter-B": ["table-2"] }
[WAITER] 👤 Current waiter ID: waiter-A
[WAITER] 🎯 My assigned table IDs: ["table-1", "table-3"]
[WAITER] 📞 All waiter calls: [15 calls]
[WAITER] 🔍 Filtering call: {
  callId: "call-123",
  tableId: "table-1",
  assignedWaiterId: null,
  myWaiterId: "waiter-A",
  isMyTable: true,
  isPending: true,
  isUnassignedCall: true,
  isAssignedToMe: false,
  shouldShow: true  ✅
}
[WAITER] 🔍 Filtering call: {
  callId: "call-456",
  tableId: "table-1",
  assignedWaiterId: "waiter-B",
  myWaiterId: "waiter-A",
  isMyTable: true,
  isPending: true,
  isUnassignedCall: false,
  isAssignedToMe: false,
  shouldShow: false  ❌
}
```

## Testing Checklist

### Setup
1. Create 2 waiter accounts (Waiter A, Waiter B)
2. Assign Table 1 to Waiter A
3. Assign Table 2 to Waiter B
4. Assign Table 3 to both waiters

### Test Cases

#### Test 1: Unassigned Call
1. Open Table 1 link
2. Click "Call Waiter" (creates unassigned call)
3. **Expected**: Waiter A sees call (table assigned to them)
4. **Expected**: Waiter B does NOT see call (table not assigned to them)

#### Test 2: Assigned Call
1. Open Table 1 link
2. In TablesPage, assign Table 1 to Waiter A
3. Click "Call Waiter" from Table 1
4. **Expected**: ONLY Waiter A sees call
5. **Expected**: Waiter B does NOT see call (even if they have other tables)

#### Test 3: Shared Table
1. Open Table 3 link (assigned to both waiters)
2. Click "Call Waiter" (unassigned call)
3. **Expected**: BOTH Waiter A and Waiter B see call
4. Waiter A accepts call
5. **Expected**: Call disappears from both dashboards

#### Test 4: Production Deployment
1. Deploy to https://elopiacoffe.onrender.com
2. Login as waiter
3. Make call from table link
4. **Expected**: No ERR_CONNECTION_REFUSED errors
5. **Expected**: Call appears on correct waiter dashboard

## Git Commits

```bash
78f0cc5 - fix: Filter calls by assignedWaiterId to show only relevant calls
0adc431 - fix: Add environment detection to WaiterPage API calls
31a1052 - fix: Restore localStorage read in WaiterPage for call filtering
```

## Files Modified

1. **packages/frontend/src/pages/WaiterPage.tsx**
   - Restored localStorage read (line 149)
   - Added environment detection (lines 84-89, 378-385)
   - Fixed filter logic (lines 169-188)
   - Enhanced debug logging (lines 158-188)

## Before vs After

### Before
❌ All waiters saw all calls for their assigned tables  
❌ No distinction between assigned and unassigned calls  
❌ Multiple waiters responding to same call  
❌ Production site couldn't connect to API  
❌ localStorage assignments ignored  

### After
✅ Waiters only see calls assigned to them OR unassigned calls  
✅ Proper call routing based on `assignedWaiterId`  
✅ Clean separation of responsibilities  
✅ Works on both localhost and production  
✅ localStorage assignments fully functional  

## Performance Impact

- **No additional API calls**: Filtering happens client-side
- **Minimal overhead**: Simple boolean checks
- **Better UX**: Waiters only see relevant calls
- **Reduced confusion**: No duplicate call handling

## Future Enhancements

1. **Real-time Updates**: Replace polling with WebSocket for instant updates
2. **Call History**: Track which waiter accepted which call
3. **Call Reassignment**: Allow managers to reassign calls between waiters
4. **Priority Calls**: Add priority levels (urgent, normal, low)
5. **Call Analytics**: Track response times per waiter

---

**Status**: ✅ Complete and deployed  
**Last Updated**: 2025-01-17  
**Tested On**: Localhost (http://localhost:5173) and Production (https://elopiacoffe.onrender.com)
