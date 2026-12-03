# Implementation Plan: Dual Kitchen System

## Overview
Implement a complete dual-kitchen system where waiters are assigned to specific kitchens (Kitchen 1 or Kitchen 2), and orders automatically route to the correct kitchen based on waiter assignment. This includes backend schema updates, API modifications, new UI pages, and enhanced waiter assignment interface.

## Context Verified
- **Backend**: Plain Node.js http server in `server.js` with Mongoose schemas (not Express)
- **Frontend**: React + TypeScript with Vite, Zustand stores, Context providers
- **Database**: MongoDB Atlas via Mongoose
- **Build Command**: `npm run build` (builds frontend to dist/)
- **Dev Commands**: Backend: `node server.js` (port 3001), Frontend: `npm run dev --workspace=packages/frontend` (port 5173)
- **Existing Files Read**:
  - `packages/frontend/src/pages/KitchenPage.tsx` (509 lines) - full kitchen UI with status management
  - `packages/frontend/src/contexts/OrderContext.tsx` (200+ lines) - order management with MongoDB sync
  - `packages/frontend/src/pages/TablesPage.tsx` (300+ lines) - table and waiter assignment
  - `server.js` (2000+ lines) - WaiterAssignment schema (line 256-269), Order schema (line 175-195)
  - `packages/frontend/src/App.tsx` - routing with /kitchen route at line ~111-118
  - `packages/frontend/src/components/Layout/BottomNavigation.tsx` - admin menu items at line ~67

---

# Implementation Plan

- [ ] 1. **Update Backend Schemas for Kitchen Assignment**
      Add `kitchenId` field to WaiterAssignment schema ('kitchen1' | 'kitchen2') and `assignedKitchen` field to Order schema with proper indexing.
      
      Files:
      - `server.js` (line 256-269: WaiterAssignment schema, line 175-195: Order schema)
      
      Changes:
      - Add to WaiterAssignment schema: `kitchenId: { type: String, enum: ['kitchen1', 'kitchen2'], required: true, default: 'kitchen1' }`
      - Add index: `waiterAssignmentSchema.index({ kitchenId: 1, status: 1 });`
      - Add to Order schema: `assignedKitchen: { type: String, enum: ['kitchen1', 'kitchen2'], default: 'kitchen1' }`
      - Add index: `orderSchema.index({ assignedKitchen: 1, status: 1, createdAt: -1 });`
      
      Verify: Run `node server.js` - MongoDB connection succeeds with no schema validation errors. Existing orders default to 'kitchen1' for backward compatibility.

- [ ] 2. **Update Order Creation API to Route by Kitchen Assignment**
      Modify POST /api/orders endpoint to lookup waiter's kitchen assignment and automatically set order.assignedKitchen. Add kitchen filtering to GET /api/orders.
      
      Files:
      - `server.js` (line 1056-1077: POST /api/orders, line 1029-1053: GET /api/orders)
      
      Changes:
      - Add helper function above POST endpoint: `async function getWaiterKitchenAssignment(waiterId) { const assignment = await WaiterAssignment.findOne({ waiterId, status: 'active' }); return assignment?.kitchenId || 'kitchen1'; }`
      - In POST /api/orders, before creating Order: `const kitchenId = await getWaiterKitchenAssignment(orderData.createdBy); orderData.assignedKitchen = kitchenId;`
      - In GET /api/orders, add query parameter handling: `if (parsedUrl.query.assignedKitchen) { filter.assignedKitchen = parsedUrl.query.assignedKitchen; }`
      - Update GET /api/waiter-assignments (line ~1792) to support `?kitchenId=kitchen1` filter
      
      Verify: Create waiter assignment with kitchenId='kitchen2' via API, create order with that waiter's ID, verify response has assignedKitchen='kitchen2'. Test GET /api/orders?assignedKitchen=kitchen2 returns correct orders.

- [ ] 3. **Create Kitchen 2 Page with Independent Order Display**
      Duplicate KitchenPage.tsx as Kitchen2Page.tsx with blue/purple theme, update OrderContext to support kitchen filtering, add Kitchen 2 to routing and navigation.
      
      Files:
      - NEW: `packages/frontend/src/pages/Kitchen2Page.tsx` (copy from KitchenPage.tsx)
      - `packages/frontend/src/contexts/OrderContext.tsx` (update Order interface and add kitchen filtering)
      - `packages/frontend/src/App.tsx` (add /kitchen2 route)
      - `packages/frontend/src/components/Layout/BottomNavigation.tsx` (add 2nd Kitchen menu item)
      
      Changes:
      - Copy KitchenPage.tsx → Kitchen2Page.tsx
      - In Kitchen2Page.tsx: Change title to '2nd Kitchen Dashboard', replace all `from-orange-600` with `from-blue-600`, replace `bg-orange-` with `bg-blue-`, replace `text-orange-` with `text-blue-`, replace `border-orange-` with `border-blue-`
      - In OrderContext.tsx: Add `export type KitchenId = 'kitchen1' | 'kitchen2';`, add `assignedKitchen?: KitchenId` to Order interface
      - Update `getKitchenOrders(kitchenId?: KitchenId)` to filter: `orders.filter(o => { if (kitchenId && (o.assignedKitchen || 'kitchen1') !== kitchenId) return false; return o.status !== 'paid'; })`
      - Add hooks: `export const useKitchen1Orders = () => { const { getKitchenOrders } = useOrderContext(); return getKitchenOrders('kitchen1'); }` and similar for kitchen2
      - Update Kitchen2Page to use `useKitchen2Orders()`, update KitchenPage to use `useKitchen1Orders()`
      - In App.tsx after /kitchen route: Add `<Route path="/kitchen2" element={<ProtectedRoute roles={['admin', 'kitchen']}><Kitchen2Page /></ProtectedRoute>} />`
      - In BottomNavigation.tsx admin menu items: Add `{ path: '/kitchen2', label: '2nd Kitchen', icon: KitchenIcon }` after kitchen entry
      
      Verify: Run `npm run dev --workspace=packages/frontend`, login as admin, navigate to /kitchen (orange theme), navigate to /kitchen2 (blue theme). Create test orders via API with assignedKitchen='kitchen1' and 'kitchen2', verify each kitchen page shows only its orders.

- [ ] 4. **Update Waiter Assignment UI for Dual-Kitchen System**
      Split TablesPage waiter assignment section into two sections: '1st Kitchen Waiters' and '2nd Kitchen Waiters' with visual separation. Include kitchenId in assignment API calls.
      
      Files:
      - `packages/frontend/src/pages/TablesPage.tsx` (waiter assignment section around line 50-150)
      
      Changes:
      - Add state: `const [selectedKitchen, setSelectedKitchen] = useState<'kitchen1' | 'kitchen2'>('kitchen1');`
      - Create two-tab UI before waiter assignment section: Kitchen 1 tab (orange theme) and Kitchen 2 tab (blue theme) that toggles selectedKitchen state
      - Add section header with visual separation: For kitchen1 use `border-l-4 border-orange-500 bg-orange-50`, for kitchen2 use `border-l-4 border-blue-500 bg-blue-50`
      - Update POST /api/waiter-assignments API calls to include `kitchenId: selectedKitchen` in assignment data
      - Filter displayed assignments by selectedKitchen when fetching from API
      - Add kitchen badge to each assignment display: `<span className={selectedKitchen === 'kitchen1' ? 'bg-orange-500' : 'bg-blue-500'}>Kitchen {selectedKitchen === 'kitchen1' ? '1' : '2'}</span>`
      - Display format: "Waiter Name → Tables: [table numbers] → Kitchen: [1st/2nd Kitchen]"
      - Ensure table call logic (line ~124-150) continues to work with kitchen context included
      
      Verify: Run `npm run dev --workspace=packages/frontend`, login as admin, navigate to /tables. Verify two kitchen tabs/sections visible. Assign waiter to tables in 1st Kitchen, check API request includes kitchenId='kitchen1'. Assign waiter in 2nd Kitchen, verify kitchenId='kitchen2'. Check MongoDB waiter-assignments collection has kitchenId field. Test order creation routes to correct kitchen.

- [ ] 5. **Integration Testing and Build Verification**
      Test complete workflow: waiter assignment → table call → order creation → kitchen routing. Verify build succeeds.
      
      Files: All modified files
      
      Test Workflow:
      1. Login as admin, assign Waiter A to tables 1,2 in Kitchen 1
      2. Assign Waiter B to tables 3,4 in Kitchen 2
      3. As Waiter A, accept table 1 call and create order
      4. As Waiter B, accept table 3 call and create order
      5. Check Kitchen 1 page shows only Waiter A's order
      6. Check Kitchen 2 page shows only Waiter B's order
      7. Update order status in each kitchen, verify notifications work
      8. Verify existing orders without assignedKitchen show in Kitchen 1
      
      Verify: Run `npm run build` - frontend build succeeds with no TypeScript errors. Run both dev servers, complete full workflow above. All features work correctly with proper kitchen routing.

---

## Digest

### Files Modified

**server.js**:
- Lines 256-269: WaiterAssignment schema
  - Add: `kitchenId: { type: String, enum: ['kitchen1', 'kitchen2'], required: true, default: 'kitchen1' }`
  - Add: `waiterAssignmentSchema.index({ kitchenId: 1, status: 1 });`
  - Tests: None (backend has no test suite)
- Lines 175-195: Order schema
  - Add: `assignedKitchen: { type: String, enum: ['kitchen1', 'kitchen2'], default: 'kitchen1' }`
  - Add: `orderSchema.index({ assignedKitchen: 1, status: 1, createdAt: -1 });`
  - Tests: None
- Lines 1056-1077: POST /api/orders endpoint
  - Add helper function `getWaiterKitchenAssignment(waiterId)` before endpoint
  - Modify to call helper and set `orderData.assignedKitchen` before creating Order
  - Tests: None
- Lines 1029-1053: GET /api/orders endpoint
  - Add query parameter filter: `if (parsedUrl.query.assignedKitchen) filter.assignedKitchen = parsedUrl.query.assignedKitchen;`
  - Tests: None
- Line ~1792: GET /api/waiter-assignments endpoint
  - Add query parameter filter: `if (parsedUrl.query.kitchenId) filter.kitchenId = parsedUrl.query.kitchenId;`
  - Tests: None

**packages/frontend/src/contexts/OrderContext.tsx**:
- Lines 16-30: Order interface
  - Add: `export type KitchenId = 'kitchen1' | 'kitchen2';`
  - Add to Order interface: `assignedKitchen?: KitchenId;`
  - Tests: None found
- Line 117: getKitchenOrders function
  - Modify signature: `getKitchenOrders: (kitchenId?: KitchenId) => Order[];`
  - Add kitchen filter logic in implementation
  - Tests: None found
- Add new exports at end of file:
  - `export const useKitchen1Orders = () => { const { getKitchenOrders } = useOrderContext(); return getKitchenOrders('kitchen1'); }`
  - `export const useKitchen2Orders = () => { const { getKitchenOrders } = useOrderContext(); return getKitchenOrders('kitchen2'); }`
  - Tests: None found

**packages/frontend/src/pages/KitchenPage.tsx**:
- Line 14: Component imports
  - Change from `getKitchenOrders()` to `useKitchen1Orders()` hook call
  - Tests: None found

**NEW FILE: packages/frontend/src/pages/Kitchen2Page.tsx**:
- Copy entire KitchenPage.tsx
  - Change title: 'Kitchen Dashboard' → '2nd Kitchen Dashboard'
  - Replace colors: orange → blue (all instances of bg-orange-, text-orange-, border-orange-, from-orange-)
  - Use `useKitchen2Orders()` hook instead of `useKitchen1Orders()`
  - Tests: None

**packages/frontend/src/App.tsx**:
- Line ~111-118: After /kitchen route
  - Add import: `import Kitchen2Page from './pages/Kitchen2Page';`
  - Add route: `<Route path="/kitchen2" element={<ProtectedRoute roles={['admin', 'kitchen']}><Kitchen2Page /></ProtectedRoute>} />`
  - Tests: None found

**packages/frontend/src/components/Layout/BottomNavigation.tsx**:
- Line 67: admin menu items array
  - Add after kitchen entry: `{ path: '/kitchen2', label: '2nd Kitchen', icon: KitchenIcon }`
  - Tests: None found

**packages/frontend/src/pages/TablesPage.tsx**:
- Lines 50-150: Waiter assignment section
  - Add state: `const [selectedKitchen, setSelectedKitchen] = useState<'kitchen1' | 'kitchen2'>('kitchen1');`
  - Add kitchen tab UI before assignment list
  - Update POST /api/waiter-assignments calls to include `kitchenId: selectedKitchen`
  - Add kitchen badges to assignment display
  - Filter assignments by selectedKitchen when fetching
  - Tests: None found

### Build & Test Commands Verified
- Build: `npm run build` - compiles frontend with Vite
- Backend start: `node server.js` - starts on port 3001
- Frontend dev: `npm run dev --workspace=packages/frontend` - starts on port 5173
- Test suite: Not actively used (no tests in package.json scripts)

### Verification Completed
- Read KitchenPage.tsx (509 lines) - confirmed full UI structure, status management, order display
- Read OrderContext.tsx (200 lines) - confirmed order management, API sync, status updates
- Read TablesPage.tsx (300 lines) - confirmed waiter assignment logic, table call handling
- Read server.js schemas - confirmed WaiterAssignment structure, Order structure, API endpoints
- Read App.tsx routing - confirmed route structure and protected route pattern
- Read BottomNavigation.tsx - confirmed menu item pattern for adding kitchen 2
