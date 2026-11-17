# Investigation Report: Critical Issues in ELOPIA Coffee Restaurant Management System

**Date:** 2024
**Investigator:** Kiro AI Agent
**Priority:** CRITICAL & URGENT

---

## Executive Summary

Three critical issues have been identified that are blocking the dual-kitchen restaurant workflow:

1. **Waiter Assignment UI Not Saving to Correct Kitchen** - Assignments for Kitchen 1 and Kitchen 2 are overwriting each other
2. **Orders Routing to Wrong Kitchen** - Kitchen assignment logic not properly using waiter's assigned kitchen + table
3. **Kitchen Ready Banner Not Syncing Cross-Device** - Polling interval too long, status updates not triggering banner refresh

All three issues have been traced to their root causes and specific fixes are provided below.

---

## Issue 1: Waiter Assignment UI Not Working

### Root Cause Analysis

**Location:** `packages/frontend/src/pages/TablesPage.tsx`

**Lines:** 149-239 (state management) and 435-472 (save logic)

**Problem:**
The TablesPage component manages separate state for Kitchen 1 and Kitchen 2 assignments (`kitchen1Assignments` and `kitchen2Assignments`), but the save logic has critical flaws:

1. **Overwriting Previous Assignments:** When saving, the code sends a POST request for each waiter assignment WITHOUT including the `kitchenId` in the MongoDB query filter. The backend's `findOne({ waiterId })` query (line 1400 in server.js) finds the FIRST matching assignment regardless of kitchen, causing Kitchen 2 assignments to overwrite Kitchen 1 assignments.

2. **Missing Kitchen Filter in Load:** The load logic (lines 149-186) queries `/api/waiter-assignments?kitchenId=kitchen1` and `/api/waiter-assignments?kitchenId=kitchen2`, but the backend GET endpoint (server.js line 1383) does NOT support the `kitchenId` query parameter - it only returns ALL active assignments without filtering by kitchen.

3. **State Desync:** The frontend loads assignments separately for each kitchen, but the backend returns ALL assignments every time, causing state confusion.

**Exact Code Issues:**

**TablesPage.tsx line 442-464:**
```typescript
const assignmentData = {
  waiterId: waiter.id,
  waiterName: waiter.name,
  tableIds: newTables,
  kitchenId: selectedKitchen,  // ← Sent but not used in query
  status: 'active',
  assignedBy: user?.username || 'admin',
};

const response = await fetch(`${API_ENDPOINTS.base}/api/waiter-assignments`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(assignmentData),
});
```

**server.js line 1398-1421:** (Waiter Assignment POST endpoint)
```javascript
const existing = await WaiterAssignment.findOne({ 
  waiterId: assignmentData.waiterId,
  status: 'active'  // ← Missing kitchenId filter!
});
```

This query finds ANY active assignment for the waiter, not the assignment for the specific kitchen, so Kitchen 2 assignments overwrite Kitchen 1.

**server.js line 1383-1392:** (Waiter Assignment GET endpoint)
```javascript
if (pathname === '/api/waiter-assignments' && req.method === 'GET') {
  try {
    const assignments = await WaiterAssignment.find({ status: 'active' });
    // ← No kitchenId filtering from query params!
    res.writeHead(200);
    res.end(JSON.stringify({ success: true, data: assignments }));
  }
}
```

### Required Fixes

**Fix 1: Update Backend GET Endpoint to Support Kitchen Filter**

**File:** `server.js`
**Line:** 1383-1392
**Change:**
```javascript
// BEFORE:
if (pathname === '/api/waiter-assignments' && req.method === 'GET') {
  try {
    const assignments = await WaiterAssignment.find({ status: 'active' });
    console.log(`✅ [WAITER-ASSIGN] Fetched ${assignments.length} active assignments from MongoDB`);
    res.writeHead(200);
    res.end(JSON.stringify({ success: true, data: assignments }));
  }
}

// AFTER:
if (pathname === '/api/waiter-assignments' && req.method === 'GET') {
  try {
    const urlParams = new URL(req.url, `http://${req.headers.host}`);
    const kitchenId = urlParams.searchParams.get('kitchenId');
    
    const query = { status: 'active' };
    if (kitchenId) {
      query.kitchenId = kitchenId;
    }
    
    const assignments = await WaiterAssignment.find(query);
    console.log(`✅ [WAITER-ASSIGN] Fetched ${assignments.length} active assignments from MongoDB${kitchenId ? ` (filtered by ${kitchenId})` : ''}`);
    res.writeHead(200);
    res.end(JSON.stringify({ success: true, data: assignments }));
  }
}
```

**Fix 2: Update Backend POST Endpoint to Include Kitchen in Query**

**File:** `server.js`
**Line:** 1398-1421
**Change:**
```javascript
// BEFORE:
const existing = await WaiterAssignment.findOne({ 
  waiterId: assignmentData.waiterId,
  status: 'active'
});

// AFTER:
const existing = await WaiterAssignment.findOne({ 
  waiterId: assignmentData.waiterId,
  kitchenId: assignmentData.kitchenId,  // ← ADD THIS
  status: 'active'
});
```

This ensures that assignments are saved and updated per kitchen, not globally per waiter.

**Fix 3: No Frontend Changes Needed**

The frontend code is already correct - it sends `kitchenId` and queries with `?kitchenId=kitchen1` and `?kitchenId=kitchen2`. Once the backend is fixed, the frontend will work correctly.

---

## Issue 2: Order Routing to Wrong Kitchen

### Root Cause Analysis

**Location:** `server.js` lines 1241-1309 (Order creation) and `getWaiterKitchenAssignment` function lines 1154-1215

**Problem:**
The `getWaiterKitchenAssignment()` function is correctly implemented and queries waiter assignments by `waiterId` and checks if the `tableId` matches. However, there's a critical issue in MenuPage order creation:

**MenuPage.tsx line 714-738:**
```typescript
// Get waiter ID and name from auth store
let waiterId = '';
let waiterName = 'Unknown Waiter';
try {
  const authState = useAuthStore.getState();
  const user = authState.user;
  if (user) {
    waiterId = user.id || user._id || user.username || '';
    waiterName = user.firstName || user.name || user.username || 'Unknown Waiter';
    console.log('[MenuPage] 👤 Waiter ID:', waiterId, 'Name:', waiterName);
  }
} catch (e) {
  console.error('[MenuPage] Error getting auth:', e);
}

// Create order with table ID, table number, and waiter ID for proper kitchen routing
const order = {
  id: `order-${Date.now()}`,
  orderNumber: `#${String(Date.now()).slice(-4)}`,
  tableId: currentTableId,              // ← CRITICAL: Include for kitchen routing
  tableNumber: currentTableNumber,
  items: cartItems.map((item) => ({
    id: item.id,
    name: item.name,
    price: item.price,
    quantity: 1,
  })),
  totalAmount: cartTotal,
  status: 'pending' as const,
  priority: 'medium' as const,
  createdAt: new Date(),
  createdBy: waiterId || waiterName,    // ← PROBLEM: waiterId may be user._id, but assignments use user.username
};
```

**The Issue:**
1. The order's `createdBy` field is set to `waiterId`, which could be `user.id`, `user._id`, or `user.username`
2. But the waiter assignments in MongoDB use `waiterId` from the `User` collection's `_id` field (MongoDB ObjectId)
3. The `getWaiterKitchenAssignment()` function queries assignments using `waiterId: orderData.createdBy`
4. If `orderData.createdBy` is a username string but assignments use MongoDB `_id`, the lookup fails

**server.js line 1154-1215:** (getWaiterKitchenAssignment function)
```javascript
async function getWaiterKitchenAssignment(waiterId, tableNumber, tableId) {
  try {
    // Find ALL assignments for this waiter
    const assignments = await WaiterAssignment.find({ 
      waiterId,  // ← This expects MongoDB _id or user.id
      status: 'active' 
    });
    
    if (!assignments || assignments.length === 0) {
      console.log(`⚠️ [ORDERS] No active assignments found for waiter ${waiterId}`);
      return null;
    }
    // ... rest of logic
  }
}
```

**server.js line 1260-1290:** (Order creation)
```javascript
// Automatically assign kitchen based on waiter's assignment AND table
if (orderData.createdBy && (orderData.tableNumber || orderData.tableId)) {
  const kitchenId = await getWaiterKitchenAssignment(
    orderData.createdBy,  // ← May be username, but assignments use _id
    orderData.tableNumber, 
    orderData.tableId
  );
  if (kitchenId) {
    orderData.assignedKitchen = kitchenId;
    console.log(`🔥 [ORDERS] Auto-assigned to ${kitchenId} based on waiter ${orderData.createdBy} and table ${orderData.tableNumber || orderData.tableId}`);
  } else {
    // Default to kitchen1 if no assignment found
    orderData.assignedKitchen = orderData.assignedKitchen || 'kitchen1';
    console.log(`🔥 [ORDERS] No waiter assignment found for table ${orderData.tableNumber || orderData.tableId}, defaulting to ${orderData.assignedKitchen}`);
  }
}
```

### Required Fixes

**Fix 1: Ensure Consistent Waiter ID Throughout System**

**Problem:** User IDs are inconsistent. Some parts use `user.id`, some use `user._id`, some use `user.username`.

**Solution:** Standardize on MongoDB `_id` for waiterId throughout the system.

**File:** `packages/frontend/src/pages/TablesPage.tsx`
**Line:** 132-151
**Change:**
```typescript
// BEFORE:
const waitersData = result.data
  .filter((user: any) => user.role === 'waiter')
  .map((user: any) => {
    const waiterId = user.id || user._id || user.username;
    return {
      id: waiterId,  // ← Inconsistent
      _id: user._id,
      name: `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username || 'Waiter',
      username: user.username,
      // ...
    };
  });

// AFTER:
const waitersData = result.data
  .filter((user: any) => user.role === 'waiter')
  .map((user: any) => {
    const waiterId = user._id.toString();  // ← Always use MongoDB _id
    return {
      id: waiterId,
      _id: user._id,
      name: `${user.firstName || user.first_name || ''} ${user.lastName || user.last_name || ''}`.trim() || user.username || 'Waiter',
      username: user.username,
      // ...
    };
  });
```

**Fix 2: MenuPage Must Use MongoDB User ID**

**File:** `packages/frontend/src/pages/MenuPage.tsx`
**Line:** 714-724
**Change:**
```typescript
// BEFORE:
if (user) {
  waiterId = user.id || user._id || user.username || '';
  waiterName = user.firstName || user.name || user.username || 'Unknown Waiter';
}

// AFTER:
if (user) {
  // CRITICAL: Use _id for assignments, fall back to id, never use username
  waiterId = user._id || user.id || '';
  waiterName = user.firstName || user.name || user.username || 'Unknown Waiter';
  console.log('[MenuPage] 👤 Waiter _id:', user._id, 'id:', user.id, 'Using:', waiterId);
}
```

**Fix 3: Backend Assignment POST Endpoint Should Log Waiter ID for Debugging**

**File:** `server.js`
**Line:** 1394-1421
**Add logging:**
```javascript
// Add after line 1399:
console.log(`🔍 [WAITER-ASSIGN] Looking for existing assignment: waiterId=${assignmentData.waiterId}, kitchenId=${assignmentData.kitchenId}`);
```

---

## Issue 3: Kitchen Ready Banner Not Syncing Cross-Device

### Root Cause Analysis

**Location:** `packages/frontend/src/contexts/OrderContext.tsx` and `KitchenPage.tsx` / `Kitchen2Page.tsx`

**Problem:**
The OrderContext polls for order updates every 10 seconds when the tab is visible, and 60 seconds when hidden. This is too slow for real-time kitchen operations where seconds matter.

**OrderContext.tsx line 74-98:**
```typescript
// Smart polling: longer interval + pause when tab hidden
useEffect(() => {
  console.log('🚀 [OrderContext] Component mounted - fetching from API');
  fetchOrders();
  
  let interval: NodeJS.Timeout;
  let isTabVisible = true;
  
  const startPolling = () => {
    // Poll every 10 seconds when active, 60 seconds when tab hidden
    const pollInterval = isTabVisible ? 10000 : 60000;  // ← TOO SLOW
    interval = setInterval(fetchOrders, pollInterval);
  };
  
  const handleVisibilityChange = () => {
    isTabVisible = !document.hidden;
    clearInterval(interval);
    if (isTabVisible) {
      fetchOrders(); // Immediate fetch when tab becomes visible
    }
    startPolling();
  };
  
  document.addEventListener('visibilitychange', handleVisibilityChange);
  startPolling();
  
  return () => {
    clearInterval(interval);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}, []);
```

**Additional Issue:** Kitchen pages (KitchenPage.tsx and Kitchen2Page.tsx) do not have independent polling - they rely ONLY on OrderContext, which means:
1. If a kitchen marks an order as "ready", it takes up to 10 seconds for the other device to poll and see the change
2. The banner display is triggered by order count changes, not by explicit status updates

**KitchenPage.tsx line 33-35:**
```typescript
const { useKitchen1Orders, updateOrderStatus, orders } = useOrderContext();
const kitchenOrders = useKitchen1Orders();
// ← No independent polling, relies on OrderContext
```

### Required Fixes

**Fix 1: Reduce OrderContext Polling Interval**

**File:** `packages/frontend/src/contexts/OrderContext.tsx`
**Line:** 80-82
**Change:**
```typescript
// BEFORE:
const pollInterval = isTabVisible ? 10000 : 60000;

// AFTER:
const pollInterval = isTabVisible ? 3000 : 15000;  // 3s active, 15s hidden
```

**Reasoning:** 3 seconds is fast enough for real-time updates without overwhelming the server. Kitchen operations need near-real-time feedback.

**Fix 2: Add Independent Polling to Kitchen Pages**

This is not strictly necessary if Fix 1 is applied, but for critical kitchen operations, adding a dedicated refresh mechanism provides redundancy.

**File:** `packages/frontend/src/pages/KitchenPage.tsx`
**Add after line 35:**
```typescript
// Add dedicated polling for kitchen-specific orders
const [, forceUpdate] = useState(0);

useEffect(() => {
  const interval = setInterval(() => {
    // Force re-render to pick up latest orders from context
    forceUpdate(prev => prev + 1);
  }, 3000);  // Poll every 3 seconds
  
  return () => clearInterval(interval);
}, []);
```

**File:** `packages/frontend/src/pages/Kitchen2Page.tsx`
**Add same code after line 35**

**Fix 3: Immediate Refresh After Status Update**

The OrderContext already calls `fetchOrders()` after status updates (line 146), which is correct. However, kitchen pages should show a loading state during updates to provide feedback.

**File:** `packages/frontend/src/pages/KitchenPage.tsx` and `Kitchen2Page.tsx`
**No change needed** - the current implementation is correct. The updateOrderStatus function in OrderContext already refreshes orders immediately after a successful update.

---

## Verification Steps

### Test Waiter Assignment Save and Load

1. **Setup:**
   - Open TablesPage as admin
   - Click "Kitchen 1" tab
   - Create waiter accounts: `waiter1` and `waiter2` via Users page

2. **Test Kitchen 1 Assignment:**
   - In TablesPage, select Kitchen 1 tab
   - Click waiter1 → Assign tables 1, 2, 3
   - Click "Save" (implicit)
   - Refresh page
   - Verify: Kitchen 1 tab shows waiter1 with tables 1, 2, 3

3. **Test Kitchen 2 Assignment:**
   - Switch to Kitchen 2 tab
   - Click waiter2 → Assign tables 4, 5, 6
   - Click "Save" (implicit)
   - Refresh page
   - Verify: Kitchen 2 tab shows waiter2 with tables 4, 5, 6
   - Switch to Kitchen 1 tab
   - Verify: Kitchen 1 STILL shows waiter1 with tables 1, 2, 3 (no overwrite)

4. **Test MongoDB Data:**
   - Check MongoDB collections:
   ```javascript
   db.waiterassignments.find({ status: 'active' })
   ```
   - Expected result: Two documents, one with `kitchenId: 'kitchen1'`, one with `kitchenId: 'kitchen2'`

### Test Order Routes to Correct Kitchen

1. **Setup:**
   - Ensure waiter1 is assigned to tables 1-3 in Kitchen 1
   - Ensure waiter2 is assigned to tables 4-6 in Kitchen 2

2. **Test Kitchen 1 Routing:**
   - Login as waiter1
   - On WaiterPage, accept call from table 1
   - Navigate to MenuPage
   - Add items to cart
   - Checkout
   - Check MongoDB:
   ```javascript
   db.orders.findOne({ tableNumber: '1' })
   ```
   - Expected: `assignedKitchen: 'kitchen1'`
   - Open KitchenPage (Kitchen 1) → Order should appear
   - Open Kitchen2Page → Order should NOT appear

3. **Test Kitchen 2 Routing:**
   - Login as waiter2
   - Accept call from table 4
   - Create order
   - Check MongoDB:
   ```javascript
   db.orders.findOne({ tableNumber: '4' })
   ```
   - Expected: `assignedKitchen: 'kitchen2'`
   - Open Kitchen2Page → Order should appear
   - Open KitchenPage (Kitchen 1) → Order should NOT appear

### Test Cross-Device Ready Banner Sync

1. **Setup:**
   - Open KitchenPage on Device A (Chrome)
   - Open WaiterPage on Device B (Firefox or another browser)
   - Create an order for Kitchen 1 from waiter1

2. **Test Ready Banner:**
   - On Device A (KitchenPage):
     - Click "Start" on the order
     - Click "Ready"
   - On Device B (WaiterPage):
     - Wait maximum 3 seconds
     - Expected: Orange banner appears: "🔔 1 order ready for pickup!"
     - Expected: Audio notification plays
   - On Device B:
     - Click "View Order" or navigate away
     - Banner should disappear

3. **Test Multiple Devices:**
   - Open WaiterPage on Device C (Safari or phone)
   - Mark another order ready on Device A
   - Expected: BOTH Device B and Device C show the ready banner within 3 seconds

---

## Implementation Plan

### Phase 1: Backend Fixes (Critical - Do First)

1. **Fix Waiter Assignment GET Endpoint** (server.js line 1383)
   - Add `kitchenId` query parameter support
   - Test: `GET /api/waiter-assignments?kitchenId=kitchen1`

2. **Fix Waiter Assignment POST Endpoint** (server.js line 1398)
   - Include `kitchenId` in `findOne()` query
   - Test: POST two assignments for same waiter, different kitchens

3. **Add Debug Logging to Order Creation** (server.js line 1260)
   - Log `waiterId`, `tableId`, and resolved `kitchenId`
   - Verify waiter ID format consistency

### Phase 2: Frontend Fixes

4. **Fix TablesPage Waiter ID Normalization** (TablesPage.tsx line 132)
   - Always use `user._id.toString()` for `waiterId`
   - Test: Verify waiter list shows correct IDs

5. **Fix MenuPage Order Creation** (MenuPage.tsx line 716)
   - Use `user._id` before `user.id`
   - Add logging to verify ID format

6. **Reduce OrderContext Polling** (OrderContext.tsx line 80)
   - Change from 10s to 3s
   - Change hidden from 60s to 15s

### Phase 3: Testing

7. **Run full test suite:**
   - Waiter assignment save/load for both kitchens
   - Order routing to correct kitchen
   - Cross-device ready banner sync
   - Multiple waiters, multiple kitchens, multiple devices

---

## Expected Behavior After Fixes

### Waiter Assignment
- Admin can assign waiter1 to Kitchen 1 tables and waiter2 to Kitchen 2 tables
- Assignments persist across page refreshes
- Assignments do not overwrite each other
- MongoDB contains separate documents per kitchen

### Order Routing
- Orders from waiter1 → Kitchen 1
- Orders from waiter2 → Kitchen 2
- KitchenPage shows only Kitchen 1 orders
- Kitchen2Page shows only Kitchen 2 orders
- No cross-contamination

### Ready Banner Sync
- Kitchen marks order ready → Banner appears on waiter devices within 3 seconds
- Multiple waiter devices all receive banner simultaneously
- Audio notification plays
- Banner dismisses after interaction

---

## Risk Assessment

**Priority:** CRITICAL
**Impact:** Complete workflow blockage
**Urgency:** Immediate fix required

**Before Fixes:**
- Restaurant cannot use dual-kitchen system
- Orders go to wrong kitchen
- Waiters miss ready notifications

**After Fixes:**
- Full dual-kitchen operation
- Orders correctly routed
- Real-time notifications work cross-device

---

## Files Requiring Changes

### Backend (2 files)
1. `server.js` - Lines 1383-1392 (GET waiter assignments)
2. `server.js` - Lines 1398-1421 (POST waiter assignments)

### Frontend (3 files)
1. `packages/frontend/src/pages/TablesPage.tsx` - Lines 132-151 (waiter ID normalization)
2. `packages/frontend/src/pages/MenuPage.tsx` - Lines 714-724 (order creation)
3. `packages/frontend/src/contexts/OrderContext.tsx` - Lines 80-82 (polling interval)

---

## Conclusion

All three issues stem from implementation gaps rather than architectural problems. The dual-kitchen system design is sound. The fixes are straightforward and low-risk:

1. **Backend:** Add kitchen filter support (2 small changes)
2. **Frontend:** Standardize waiter ID usage (2 small changes)
3. **Polling:** Reduce interval from 10s to 3s (1 small change)

**Total Estimated Fix Time:** 30-45 minutes
**Testing Time:** 60 minutes
**Total Deployment Time:** 2 hours maximum

**Priority Order:**
1. Fix backend waiter assignment endpoints (blocks everything)
2. Fix frontend waiter ID normalization (enables order routing)
3. Reduce polling interval (improves UX)

Once these fixes are applied, the ELOPIA Coffee dual-kitchen system will be fully operational.
