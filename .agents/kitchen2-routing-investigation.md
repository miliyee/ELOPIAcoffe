# Kitchen2 Routing Investigation Report

## Summary
**ROOT CAUSE**: 13 out of 21 orders (62%) have **no assignedKitchen field** because they were created with `createdBy="Unknown Waiter"` instead of a valid waiter ID. The server's `getWaiterKitchenAssignment()` function cannot look up assignments for "Unknown Waiter", so these orders default to `undefined` instead of being assigned to any kitchen.

**Distribution**:
- Kitchen1: 7 orders (33%)
- Kitchen2: 1 order (5%)
- **No assignedKitchen: 13 orders (62%)** ← THE PROBLEM

## Evidence

### 1. Order Distribution in MongoDB
Query results from `orders` collection:
```
Total orders: 21
Kitchen1 orders: 7
Kitchen2 orders: 1
No assignedKitchen: 13
```

Sample orders showing the issue:
```
Order #7466: createdBy="Unknown Waiter", kitchen=undefined, table=Unknown, tableId=undefined
Order #8585: createdBy="Unknown Waiter", kitchen=undefined, table=Unknown, tableId=undefined
Order #6558: createdBy="Unknown Waiter", kitchen=undefined, table=Unknown, tableId=undefined
Order #1205: createdBy="Unknown Waiter", kitchen=undefined, table=Unknown, tableId=undefined
Order #3001: createdBy="Unknown Waiter", kitchen=undefined, table=Unknown, tableId=undefined
```

### 2. Waiter Assignments ARE Configured Correctly
Query results from `waiterassignments` collection:
```
Total active assignments: 4

Waiter Test Waiter Kitchen2 (ID: test-waiter-456): Kitchen=kitchen2, Tables=[table-5]
Waiter waiter (ID: 6ada35e6a7ab8c0eccf0bac4): Kitchen=kitchen2, Tables=[table-1794491556018, ...]
Waiter John Smith (ID: 6afb681afd0edfe767d7738e): Kitchen=kitchen1, Tables=[table-1794580674606, ...]
Waiter Waiter Staff (ID: 6afb681afd0edfe767d7738c): Kitchen=kitchen2, Tables=[table-1794580713806, ...]
```

**3 out of 4 waiters are assigned to kitchen2**, yet only 1 order went there. The assignments exist but are not being used.

### 3. The Problem: MenuPage Creates Orders Without Valid Waiter ID

**File**: `packages/frontend/src/pages/MenuPage.tsx` (lines 247-253)

```typescript
// Get waiter ID and name from auth store
let waiterId = '';
let waiterName = 'Unknown Waiter';
try {
  const authState = useAuthStore.getState();
  const user = authState.user;
  if (user) {
    // CRITICAL: Use _id for assignments, fall back to id, never use username for waiterId
    waiterId = user._id || user.id || '';
    waiterName = user.firstName || user.name || user.username || 'Unknown Waiter';
    console.log('[MenuPage] 👤 Waiter _id:', user._id, 'id:', user.id, 'Using:', waiterId);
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
  items: cartItems.map((item) => ({...})),
  totalAmount: cartTotal,
  status: 'pending' as const,
  priority: 'medium' as const,
  createdAt: new Date(),
  createdBy: waiterId || waiterName,    // ← BUG: Falls back to "Unknown Waiter" string
};
```

**THE BUG**: When `user._id` and `user.id` are both undefined/empty, `waiterId` becomes an empty string, and the code falls back to `waiterName`, which defaults to `"Unknown Waiter"`.

### 4. Server-Side Cannot Route Orders Without Valid Waiter ID

**File**: `server.js` (lines 1327-1362)

The POST `/api/orders` endpoint calls `getWaiterKitchenAssignment()`:

```javascript
// Create order
if (pathname === '/api/orders' && req.method === 'POST') {
  const orderData = JSON.parse(body);
  console.log('🔥 [ORDERS] Creating new order:', orderData);
  
  // Automatically assign kitchen based on waiter's assignment AND table
  if (orderData.createdBy && (orderData.tableNumber || orderData.tableId)) {
    const kitchenId = await getWaiterKitchenAssignment(
      orderData.createdBy,    // ← Receives "Unknown Waiter" string
      orderData.tableNumber, 
      orderData.tableId
    );
    if (kitchenId) {
      orderData.assignedKitchen = kitchenId;
      console.log(`🔥 [ORDER] Auto-assigned to ${kitchenId} based on waiter + table`);
    } else {
      // Default to kitchen1 if no assignment found
      orderData.assignedKitchen = orderData.assignedKitchen || 'kitchen1';
      console.log(`🔥 [ORDER] No waiter assignment found, defaulting to ${orderData.assignedKitchen}`);
    }
  }
  ...
}
```

**File**: `server.js` (lines 1213-1290) - `getWaiterKitchenAssignment()` function

```javascript
async function getWaiterKitchenAssignment(waiterId, tableNumber, tableId) {
  console.log(`[KITCHEN-LOOKUP] Starting lookup for waiter: "${waiterId}", table: ${tableNumber || tableId}`);
  
  // Query WaiterAssignment collection for this waiterId
  let assignments = await WaiterAssignment.find({ 
    waiterId: waiterId,    // ← Searches for waiterId="Unknown Waiter"
    status: 'active' 
  });
  
  if (!assignments || assignments.length === 0) {
    console.log(`[KITCHEN-LOOKUP] NO ACTIVE ASSIGNMENTS found for waiter "${waiterId}"`);
    return null;    // ← Returns null, order gets undefined assignedKitchen
  }
  ...
}
```

When `waiterId="Unknown Waiter"`, the MongoDB query finds **zero assignments** because no WaiterAssignment document has `waiterId: "Unknown Waiter"`. The function returns `null`, and the order's `assignedKitchen` field remains undefined.

### 5. Why user._id is Missing

**File**: `packages/frontend/src/store/authStore.ts` (lines 1-5)

```typescript
import { create } from 'zustand';
import { User, AuthToken } from '../types';
```

The `User` type is imported from `'../types'`, but the login response from the server includes both `id` and `_id`:

**File**: `server.js` (lines 652-660) - Login endpoint response

```javascript
res.end(JSON.stringify({
  success: true,
  data: {
    accessToken: token,
    refreshToken: token,
    user: {
      id: user._id.toString(),
      _id: user._id.toString(), // ← Server sends _id
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role
    }
  }
}));
```

The server correctly sends `_id`, but somewhere in the frontend flow (either the User type definition doesn't include `_id`, or the authStore isn't preserving it), the `user._id` field is not available when MenuPage reads it.

### 6. Why Kitchen2 Shows Only 1 Order

The logs show:
```
OrderContext.tsx:58 🔥 [OrderContext] Fetching orders from API (filtered by kitchen2)
OrderContext.tsx:81 ✅ [OrderContext] Loaded 1 orders (0 ready, 0 new ready)
```

The Kitchen2 page filters by `assignedKitchen='kitchen2'`, which correctly returns the 1 order that was properly assigned. The 13 orders with `assignedKitchen=undefined` don't match the filter, so they don't appear.

## Root Cause Chain

1. **MenuPage** tries to get `user._id` from authStore → gets `undefined`
2. **MenuPage** falls back to `user.id` → gets `undefined`
3. **MenuPage** falls back to `waiterName` → `"Unknown Waiter"`
4. **Order** is created with `createdBy: "Unknown Waiter"`
5. **Server** calls `getWaiterKitchenAssignment("Unknown Waiter", ...)` → finds no assignments
6. **Server** leaves `assignedKitchen` as `undefined` (not even defaulting to kitchen1)
7. **Order** is saved to MongoDB with no `assignedKitchen` field
8. **Kitchen2 page** filters by `assignedKitchen='kitchen2'` → doesn't match undefined orders

## Recommendations

### Fix 1: Ensure authStore Preserves user._id (CRITICAL)
**File**: `packages/frontend/src/store/authStore.ts`

Verify the `User` type includes `_id`:
```typescript
interface User {
  id: string;
  _id: string;  // ← Add this if missing
  username: string;
  firstName: string;
  lastName: string;
  role: string;
  // ... other fields
}
```

### Fix 2: Add Defensive Defaulting in MenuPage
**File**: `packages/frontend/src/pages/MenuPage.tsx` (line 265)

```typescript
createdBy: waiterId || waiterName,    // ← BEFORE (falls back to string)
```

Change to:
```typescript
createdBy: waiterId || user?.id || 'system',    // ← AFTER (never use name string)
```

### Fix 3: Server Should Default to kitchen1 When Assignment Lookup Fails
**File**: `server.js` (line 1347)

The code already has this logic, but it's not executing because `assignedKitchen` stays `undefined`. Change line 1362 to enforce the default:

```javascript
} else {
  // Default to kitchen1 if no createdBy field
  orderData.assignedKitchen = orderData.assignedKitchen || 'kitchen1';
  console.log(`🔥 [ORDER] No createdBy field, defaulting to ${orderData.assignedKitchen}`);
}

// ENFORCE: Always default to kitchen1 if still undefined
if (!orderData.assignedKitchen) {
  orderData.assignedKitchen = 'kitchen1';
  console.log(`🔥 [ORDER] FALLBACK: No kitchen assigned, defaulting to kitchen1`);
}
```

### Fix 4: Fix Existing Orders in Database
Run this script to assign the 13 orphaned orders to kitchen1:

```javascript
const mongoose = require('mongoose');
await mongoose.connect(MONGODB_URI);
const Order = mongoose.model('Order', orderSchema);

const result = await Order.updateMany(
  { assignedKitchen: { $exists: false } },
  { $set: { assignedKitchen: 'kitchen1' } }
);
console.log(`Fixed ${result.modifiedCount} orders`);
```

## Conclusion

The kitchen2 routing system is correctly configured with assignments and tables. The problem is entirely in the order creation flow: when orders are created with `createdBy="Unknown Waiter"` (a fallback string instead of a valid user ID), the server cannot look up which kitchen that waiter is assigned to, so the orders end up with no `assignedKitchen` field at all. These orders are invisible to both Kitchen1 and Kitchen2 pages because both filter by `assignedKitchen` value.

Fix the authStore to preserve `user._id`, and add defensive defaults so orders always get a kitchen assignment.
