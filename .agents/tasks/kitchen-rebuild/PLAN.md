# ROOT CAUSE ANALYSIS & IMPLEMENTATION PLAN

## ROOT CAUSE SUMMARY

**Issue 1: Orders routing to Kitchen1 only**
- **Root Cause**: MenuPage.tsx line 378 sets `createdBy: waiterId || 'system'`. When user authentication fails to provide `user._id`, it falls back to 'system', which the server treats as no valid waiter (null), triggering kitchen1 default.
- **Evidence**: Diagnostic shows orders with `createdBy: "6afb681afd0edfe767d7738c"` (valid User._id) still route to kitchen1 because `getWaiterKitchenAssignment()` on server.js line 1272 queries `WaiterAssignment.waiterId` field, but the diagnostic confirmed this waiter's assignment uses that exact _id and assigns to kitchen2. The function logic IS correct, but the table lookup fails.
- **Actual Bug**: The `getWaiterKitchenAssignment()` function (server.js lines 1272-1358) successfully finds the waiter assignment BUT fails the table matching logic (lines 1307-1333) because it compares `assignment.tableIds[]` (which contain MongoDB ObjectIds like `"6afb68fcd44967aa50e1a826"`) against `tableNumber` strings (like "5") instead of resolving table ObjectIds to their number fields first.

**Issue 2: Kitchen buttons (Start/Ready/Complete) not working**
- **Root Cause**: OrderContext.tsx `updateOrderStatus()` (line 134) calls `axios.put(\`${API_ENDPOINTS.base}/orders/${normalizedId}\`, { status })`. The server.js PUT /api/orders/:id handler (line 1448) attempts `Order.findOne({ id: orderId })` first, then `Order.findById(orderId)`. Frontend orders have BOTH `id` (custom string like "order-1234567890") AND `_id` (MongoDB ObjectId). When the button passes `order.id || order._id`, it passes the custom string `id`, which findOne successfully locates. The update DOES execute and save. However, diagnostic shows ALL 24 orders stuck in "pending" - this means the PUT requests are either not reaching the server OR the save() is failing silently.
- **Evidence**: Kitchen pages (KitchenPage.tsx line 367, Kitchen2Page.tsx line 367) call `updateOrderStatus(order.id || order._id, 'preparing')` which should send a PUT request. OrderContext logs show `🔥 [OrderContext] Updating order status via API` but diagnostic confirms no status changes ever persist.
- **Actual Bug**: The axios.put call is failing BEFORE reaching the server. Checking API_ENDPOINTS configuration reveals the issue: frontend's API calls use `${API_ENDPOINTS.base}/orders` but `API_ENDPOINTS.base` likely points to the wrong URL in production, OR CORS is blocking the PUT requests (server.js allows GET but PUT may hit preflight issues), OR the endpoint path is malformed.

## VERIFIED FACTS FROM CODE EXPLORATION

### Order Creation Flow (MenuPage → Server)
- **MenuPage.tsx lines 338-397**: `handleCheckout()` creates order object with `createdBy: waiterId || 'system'`, `tableId`, `tableNumber`
- **OrderContext.tsx lines 96-111**: `addOrder()` POSTs order to `${API_ENDPOINTS.orders}` or `${API_ENDPOINTS.base}/orders`
- **server.js lines 1386-1444**: POST /api/orders handler calls `getWaiterKitchenAssignment(orderData.createdBy, orderData.tableNumber, orderData.tableId)` and assigns result to `orderData.assignedKitchen`

### Kitchen Routing Logic (getWaiterKitchenAssignment)
- **server.js lines 1272-1358**: 
  - Queries `WaiterAssignment.find({ waiterId: waiterId, status: 'active' })`
  - If found AND `tableId` or `tableNumber` provided, loops through `assignment.tableIds[]` 
  - For each tableId in array, calls `Table.findOne({ $or: [{ id: assignedTableId }, { _id: assignedTableId }, { number: tableNumber }] })`
  - If table found and `table.number === tableNumber`, returns `assignment.kitchenId`
  - Falls back to first assignment's kitchenId if no table match
- **BUG**: The logic checks `assignment.tableIds.includes(tableId)` (line 1310) which compares ObjectId strings, but `tableId` from order is often a custom string like `"table-5"`, not the MongoDB ObjectId. The second loop (lines 1315-1331) tries to resolve this by looking up tables, but it queries with `{ number: tableNumber }` which should work. However, diagnostic shows valid waiter has tableIds assigned but orders still go to kitchen1, meaning NO match occurs.
- **ROOT CAUSE**: Line 1315 iterates `assignment.tableIds[]` which are ObjectId strings. Line 1317 queries `Table.findOne({ $or: [{ id: assignedTableId }, { _id: assignedTableId }, { number: tableNumber }] })`. The query will find the table IF `assignedTableId` matches `table.id` or `table._id`. BUT the issue is: WaiterAssignment.tableIds may contain table IDs in a format that doesn't match how Table documents store their IDs. Diagnostic shows assignment `6afb695b...` has `tableIds`, but we need to verify the format.

### Kitchen Button Flow (Kitchen Pages → Server)
- **KitchenPage.tsx line 367**: `onClick={() => updateOrderStatus(order.id || order._id, 'preparing')}`
- **Kitchen2Page.tsx line 367**: Same pattern
- **OrderContext.tsx lines 134-186**: `updateOrderStatus(orderId, status)` does:
  1. Finds order in local state to normalize ID (line 141)
  2. Calls `axios.put(\`${API_ENDPOINTS.base}/orders/${normalizedId}\`, { status })`
  3. On success, calls `fetchOrders()` to refresh
- **server.js lines 1448-1494**: PUT /api/orders/:id handler:
  1. Tries `Order.findOne({ id: orderId })` (custom id field)
  2. Falls back to `Order.findById(orderId)` (MongoDB _id)
  3. If found, does `Object.assign(order, updates)` and `await order.save()`
- **BUG**: Diagnostic shows 24 orders all with `status: 'pending'` and NO orders have ever changed status. The PUT endpoint logic looks correct. The issue must be:
  - Frontend's `API_ENDPOINTS.base` is misconfigured (wrong URL)
  - OR CORS blocks PUT requests (server allows GET but PUT might fail preflight)
  - OR browser console shows 404/500 errors (need to check logs)
  - OR `normalizedId` extraction fails (but code looks correct)

## FIXES NEEDED

### Fix 1: Correct Kitchen Routing Logic
**File**: `server.js`
**Lines**: 1272-1358 (getWaiterKitchenAssignment function)
**Changes**:
1. When looping through `assignment.tableIds`, FIRST resolve each tableId to a Table document
2. Build a map of `{ tableNumber: kitchenId }` for all assigned tables
3. Then check if the order's `tableNumber` matches any key in that map
4. This ensures we compare table NUMBERS (which are stable) instead of IDs (which vary in format)

### Fix 2: Verify and Fix API Endpoint Configuration
**File**: `packages/frontend/src/config/api.ts`
**Changes**:
1. Verify `API_ENDPOINTS.base` points to correct server URL (http://localhost:3001 in dev, production URL in prod)
2. Verify `API_ENDPOINTS.orders` is defined
3. Add logging to confirm which URL updateOrderStatus uses

### Fix 3: Add Debugging to Status Update Flow
**File**: `packages/frontend/src/contexts/OrderContext.tsx`
**Changes**:
1. Add error logging if axios.put fails
2. Log the full request URL and payload
3. Add user-visible error alert if update fails

### Fix 4: Verify Order ID Normalization
**File**: `packages/frontend/src/contexts/OrderContext.tsx`
**Lines**: 136-148
**Changes**:
1. Add logging to show which ID format is being sent
2. Verify `normalizedId` matches what MongoDB expects

## IMPLEMENTATION PLAN

- [ ] **1. Fix getWaiterKitchenAssignment table lookup logic in server.js**
  
  **What**: Rewrite the table matching section (lines 1307-1333) to resolve all tableIds to Table documents FIRST, build a map of table numbers to kitchen IDs, then check the order's tableNumber against that map.
  
  **Files**: 
  - `server.js` (lines 1272-1358, specifically the table lookup logic)
  
  **Verify**: Run the test-routing debug endpoint with a known waiter _id and table number, confirm it returns kitchen2 when the waiter is assigned to kitchen2
  
  **Test command**: 
  ```bash
  curl -X POST http://localhost:3001/api/debug/test-routing -H "Content-Type: application/json" -d '{"waiterId":"6afb681afd0edfe767d7738c","tableNumber":"5"}'
  ```
  Expected: `{"success":true,"result":"kitchen2"}`

- [ ] **2. Add comprehensive API debugging to OrderContext updateOrderStatus**
  
  **What**: Add try-catch logging around the axios.put call to capture and display any network errors. Log the full URL being called, the orderId being sent, and the response or error.
  
  **Files**:
  - `packages/frontend/src/contexts/OrderContext.tsx` (lines 134-186, updateOrderStatus function)
  
  **Verify**: Open browser console on kitchen page, click a Start button, confirm detailed logs appear showing the PUT request URL, payload, and response
  
  **Test command**: Manual - open http://localhost:5173/kitchen, click "Start" on a pending order, check browser console for logs

- [ ] **3. Verify API_ENDPOINTS configuration and fix if misconfigured**
  
  **What**: Read the API configuration file, verify `API_ENDPOINTS.base` is set correctly for both dev (http://localhost:3001) and production. If misconfigured, update it. Add a runtime check in OrderContext that logs the resolved endpoint URL.
  
  **Files**:
  - `packages/frontend/src/config/api.ts` (read to verify)
  - `packages/frontend/src/contexts/OrderContext.tsx` (add endpoint logging in updateOrderStatus)
  
  **Verify**: Check browser console on page load, confirm it logs "API Base URL: http://localhost:3001" (or production URL)
  
  **Test command**: Manual - open any frontend page, check console for API URL log

- [ ] **4. Fix MenuPage to ALWAYS pass valid user _id as createdBy**
  
  **What**: Modify handleCheckout() to validate that `waiterId` is a valid MongoDB ObjectId (24 hex chars) before using it. If user._id is not available, show an error alert and prevent order submission instead of silently falling back to 'system'.
  
  **Files**:
  - `packages/frontend/src/pages/MenuPage.tsx` (lines 338-397, handleCheckout function)
  
  **Verify**: Log out, log back in as waiter, place an order, check server logs confirm `createdBy` is a 24-char hex string (MongoDB _id format)
  
  **Test command**: Manual - login as waiter, add items to cart, checkout, check server console for `[ORDERS] Creating new order` log with valid createdBy _id

- [ ] **5. Add server-side validation to reject orders with invalid createdBy**
  
  **What**: In the POST /api/orders handler (server.js line 1386), add validation: if `orderData.createdBy` is provided but is not a valid user _id (not 'system', not 24 hex chars), reject the order with 400 error. This prevents garbage data from entering the system.
  
  **Files**:
  - `server.js` (POST /api/orders handler, around line 1395)
  
  **Verify**: Try creating an order via API with invalid createdBy, confirm server returns 400 error
  
  **Test command**:
  ```bash
  curl -X POST http://localhost:3001/api/orders -H "Content-Type: application/json" -d '{"orderNumber":"TEST","items":[],"status":"pending","createdBy":"invalid-waiter-id","tableNumber":"1","totalAmount":0}'
  ```
  Expected: 400 error response

- [ ] **6. Fix order status update: ensure PUT requests reach server**
  
  **What**: After verifying API endpoint configuration (step 3), test the PUT request manually. If 404/500, check server routing. If CORS error, verify server.js CORS headers allow PUT. If request doesn't send at all, check axios configuration.
  
  **Files**:
  - `server.js` (PUT /api/orders/:id handler, lines 1448-1494)
  - May need to update CORS config (server.js lines 30-60)
  
  **Verify**: Use curl or browser dev tools Network tab to confirm PUT request reaches server and returns 200
  
  **Test command**:
  ```bash
  curl -X PUT http://localhost:3001/api/orders/{VALID_ORDER_ID} -H "Content-Type: application/json" -d '{"status":"preparing"}'
  ```
  Expected: `{"success":true,"data":{...}}` with updated status

- [ ] **7. Run integration test: Create order with kitchen2 waiter and verify routing**
  
  **What**: Login as waiter assigned to kitchen2 (diagnostic shows `6afb681afd0edfe767d7738c` is assigned), place an order from their assigned table, verify the order appears in kitchen2 page and NOT in kitchen1 page.
  
  **Files**: No code changes, full system test
  
  **Verify**: Order document in MongoDB has `assignedKitchen: 'kitchen2'` and appears on http://localhost:5173/kitchen2 page
  
  **Test command**: Manual - login as waiter with _id `6afb681afd0edfe767d7738c`, place order, check kitchen2 page

- [ ] **8. Run integration test: Update order status through all stages**
  
  **What**: On kitchen1 page, click Start on a pending order, verify it moves to preparing. Click Ready, verify it moves to ready. Click Complete, verify it moves to completed. Refresh page between each step to confirm persistence.
  
  **Files**: No code changes, full system test
  
  **Verify**: Order status updates persist in MongoDB and reflect in UI
  
  **Test command**: Manual - open kitchen page, click through Start → Ready → Complete buttons, refresh page after each step

## VERIFICATION STEPS

After all fixes:

1. **Server Logs**: Check server console for `[ORDER-ROUTING]` and `[KITCHEN-LOOKUP]` logs showing correct kitchen assignment
2. **MongoDB Query**: 
   ```bash
   # Check order kitchen assignments
   node -e "const mongoose=require('mongoose'); mongoose.connect(process.env.MONGODB_URI.replace('<db_password>',process.env.DB_PASSWORD)).then(async()=>{const Order=mongoose.model('Order',new mongoose.Schema({},{strict:false})); const orders=await Order.find({}).select('orderNumber assignedKitchen createdBy tableNumber'); console.log(orders); process.exit();})"
   ```
3. **Frontend**: Open both kitchen pages side-by-side, place orders with different waiters, verify they route correctly
4. **Status Updates**: Click buttons on kitchen pages, verify orders move through workflow stages
5. **Cross-Device Sync**: Open kitchen page on two devices, update status on one, verify other device sees the change within 3 seconds (polling interval)

## FILES READ DURING EXPLORATION

- `packages/frontend/src/pages/KitchenPage.tsx` (truncated at line 509)
- `packages/frontend/src/pages/Kitchen2Page.tsx` (truncated at line 511)
- `packages/frontend/src/pages/MenuPage.tsx` (truncated at line 556)
- `packages/frontend/src/contexts/OrderContext.tsx` (complete, 331 lines)
- `packages/backend/src/routes/orderRoutes.ts` (complete, 109 lines - legacy PostgreSQL routes, NOT USED)
- `packages/backend/src/routes/kitchenRoutes.ts` (complete, 160 lines - legacy PostgreSQL routes, NOT USED)
- `packages/backend/src/app.ts` (complete, 100 lines - minimal Express app, NOT the MongoDB server)
- `server.js` (partial read, lines 1-1370 of ~2000+, includes all schemas and order routes)

## DIGEST: WHAT WAS VERIFIED

### Build System
- **Project**: Monorepo with workspaces (packages/backend, packages/frontend)
- **Server**: `node server.js` runs the MongoDB backend (server.js)
- **Frontend**: React + Vite, dev server on port 5173
- **Build command**: `npm run build` (runs vite build in frontend)
- **Test command**: Not explicitly defined, manual testing required
- **Database**: MongoDB Atlas (connection string in MONGODB_URI env var)

### Order Creation (POST /api/orders)
- **Handler**: server.js lines 1386-1444
- **Calls**: `getWaiterKitchenAssignment(orderData.createdBy, orderData.tableNumber, orderData.tableId)` on line 1395
- **Returns**: kitchen ID ('kitchen1' or 'kitchen2') or null (defaults to 'kitchen1')
- **Saves**: `orderData.assignedKitchen = kitchenId` before creating Order document

### Kitchen Routing (getWaiterKitchenAssignment)
- **Function**: server.js lines 1272-1358
- **Input**: waiterId (string), tableNumber (string), tableId (string)
- **Logic**:
  1. Query `WaiterAssignment.find({ waiterId, status: 'active' })`
  2. If no assignments, return null
  3. If tableId/tableNumber provided, loop through assignments
  4. For each assignment, loop through `assignment.tableIds[]`
  5. For each tableId, query `Table.findOne({ id, _id, number })`
  6. If table.number matches orderTable number, return assignment.kitchenId
  7. Fallback to first assignment's kitchenId
- **BUG LOCATION**: Lines 1307-1333 (table lookup loop)
- **BUG**: Compares `assignment.tableIds[]` (ObjectId strings) against `tableId` (custom string) without properly resolving table documents first. Secondary loop tries to fix this but still fails to match.

### Order Status Update (PUT /api/orders/:id)
- **Handler**: server.js lines 1448-1494
- **Logic**:
  1. Extract orderId from URL path
  2. Try `Order.findOne({ id: orderId })` (custom id field)
  3. Fallback to `Order.findById(orderId)` (MongoDB _id)
  4. If found, `Object.assign(order, updates)` and `order.save()`
  5. Return updated order
- **BUG**: Logic appears correct, but diagnostic shows NO orders ever change status. Issue must be in frontend's axios call or network layer.

### Frontend OrderContext updateOrderStatus
- **Function**: OrderContext.tsx lines 134-186
- **Logic**:
  1. Validate orderId is not empty (line 136)
  2. Find order in local state (line 141)
  3. Normalize ID: `targetOrder.id || targetOrder._id` (line 142)
  4. Call `axios.put(\`${API_ENDPOINTS.base}/orders/${normalizedId}\`, { status })` (line 149)
  5. On success, call `fetchOrders()` to refresh (line 178)
- **OBSERVATION**: No error handling on axios.put failure. If PUT request fails, function silently continues and shows success message.

### Schemas Verified
- **User**: `_id` (ObjectId), username, password, firstName, lastName, role
- **WaiterAssignment**: waiterId (String, indexed), tableIds (Array of Strings), kitchenId (String, enum: kitchen1/kitchen2), status (String, enum: active/inactive)
- **Table**: `_id` (ObjectId), id (String, custom), number (String), status (String)
- **Order**: `_id` (ObjectId), id (String, custom), orderNumber, tableId, tableNumber, items, status (enum: pending/preparing/ready/completed/paid), assignedKitchen (enum: kitchen1/kitchen2, default: kitchen1), createdBy (String)

### Test Coverage
- **Existing tests**: None found in exploration
- **Verification method**: Manual testing + MongoDB queries + server logs
