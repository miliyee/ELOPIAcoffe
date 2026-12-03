# MongoDB Persistence Investigation & Fix Plan

## Executive Summary

**CRITICAL FINDING**: The restaurant management system has a **severe data persistence issue**. Most sections are using **in-memory React state**, **localStorage**, or **sample data** instead of MongoDB API, causing data to disappear on refresh and preventing cross-device synchronization.

---

## 🔍 Investigation Findings

### Project Structure
- **Root**: `c:\Users\Milion's\Desktop\Desktop\Resturant\restaurant-management-system`
- **Frontend**: `packages/frontend/src`
- **Backend Server**: `server.js` (MongoDB + Mongoose)
- **Mock Server**: `mock-server.js` (in-memory only, for development)
- **Database**: MongoDB Atlas (configured via `MONGODB_URI` in `.env`)

### Current Backend Server Status
✅ **`server.js` EXISTS** with full MongoDB implementation:
- Mongoose schemas defined for: Users, MenuItems, Tables, WaiterCalls, Orders
- API endpoints implemented for all entities
- Connected to MongoDB Atlas
- Default users seeded on startup

### API Endpoints Available (from server.js)
```
✅ /api/auth/login          - Authentication
✅ /api/users               - User management
✅ /api/menu-items          - Menu items (full CRUD)
✅ /api/tables              - Table management (full CRUD)
✅ /api/waiter-calls        - Waiter calls (full CRUD)
✅ /api/dashboard           - Dashboard stats
❌ /api/orders              - Schema exists, NO endpoints
❌ /api/finance/*           - NO schemas, NO endpoints
❌ /api/attendance/*        - NO schemas, NO endpoints
❌ /api/robots/*            - NO schemas, NO endpoints
❌ /api/kitchen/*           - NO schemas, NO endpoints
❌ /api/cashier/*           - NO schemas, NO endpoints
❌ /api/expense/*           - NO schemas, NO endpoints
```

---

## 📊 Context/Store Analysis by Section

### ✅ WORKING CORRECTLY (Reference Pattern)

#### 1. **MenuContext.tsx**
- **Location**: `packages/frontend/src/contexts/MenuContext.tsx`
- **Storage**: ✅ **MongoDB API ONLY** (no localStorage)
- **Pattern**: 
  - Fetches from `/api/menu-items` on mount
  - All CRUD operations via API
  - 5-second polling for real-time sync
  - Uses async/await with proper error handling
- **Status**: ✅ **WORKS PERFECTLY** - This is the reference pattern to follow!

#### 2. **authStore.ts**
- **Location**: `packages/frontend/src/store/authStore.ts`
- **Storage**: localStorage for tokens (acceptable for auth)
- **Pattern**: Uses `/api/auth/login` endpoint
- **Status**: ✅ Works correctly (auth should use localStorage)

---

### ❌ BROKEN SECTIONS (Need MongoDB API Integration)

#### 3. **OrderContext.tsx** 
- **Location**: `packages/frontend/src/contexts/OrderContext.tsx`
- **Current Storage**: 🔴 **localStorage ONLY** (`restaurant-orders`)
- **Issues**:
  - Line 19-60: Initializes from localStorage with aggressive polling
  - Line 62-65: Saves to localStorage on every change
  - Line 73-93: Polls localStorage every 500ms (wasteful)
  - Line 96-115: Listens to storage events for cross-tab sync
  - NO API calls anywhere
- **Backend Status**: ❌ Order schema exists but NO API endpoints
- **Fix Priority**: 🔴 **CRITICAL** (orders are core business logic)

#### 4. **FinanceContext.tsx**
- **Location**: `packages/frontend/src/contexts/FinanceContext.tsx`
- **Current Storage**: 🔴 **Sample data + localStorage** (`restaurant-transactions`)
- **Issues**:
  - Line 35-82: Initializes with hardcoded sample transactions
  - Line 85-88: Saves to localStorage on every change
  - All CRUD operations are local only
  - NO API calls anywhere
- **Backend Status**: ❌ NO finance schema, NO API endpoints
- **Fix Priority**: 🔴 **CRITICAL** (financial data must persist)

#### 5. **tableStore.ts**
- **Location**: `packages/frontend/src/store/tableStore.ts`
- **Current Storage**: 🟡 **Hybrid** (localStorage + some API calls)
- **Issues**:
  - Line 50-54: Storage helper references localStorage (commented out)
  - Line 64-153: All store mutations save to localStorage
  - Line 174-193: Has `callWaiter` that DOES call API (line 145)
  - Line 195-236: Has `acceptCall` that DOES call API (line 226)
  - Line 304-317: Has `syncWaiterCallsFromAPI` and `syncTablesFromAPI` methods
  - **PROBLEM**: Partial integration - creates race conditions between local state and API
- **Backend Status**: ✅ API endpoints exist (`/api/tables`, `/api/waiter-calls`)
- **Fix Priority**: 🟡 **HIGH** (partially working but inconsistent)

#### 6. **robotStore.ts**
- **Location**: `packages/frontend/src/store/robotStore.ts`
- **Current Storage**: 🔴 **In-memory Map objects ONLY**
- **Issues**:
  - Line 158-164: `robots: new Map()` - pure in-memory
  - Line 198: `missions: new Map()` - pure in-memory
  - Line 220: `events: []` - pure in-memory array
  - Line 229: `errors: []` - pure in-memory array
  - Line 239: `destinations: []` - pure in-memory array
  - NO persistence layer at all
  - Line 151: `isDemoMode: true` flag suggests demo data
- **Backend Status**: ❌ NO robot schema, NO API endpoints
- **Fix Priority**: 🟡 **MEDIUM** (robot feature may be optional)

#### 7. **logoStore.ts**
- **Location**: `packages/frontend/src/store/logoStore.ts`
- **Current Storage**: Not examined yet
- **Backend Status**: `/api/system/logo` exists in mock-server.js
- **Fix Priority**: 🟢 **LOW** (system setting, less critical)

---

### 📄 Pages Using Broken Contexts (High Impact)

#### DashboardPage.tsx & AdminDashboardPage.tsx
- **Issues**:
  - Reads from localStorage for finance data (line 92-129 in DashboardPage)
  - Reads from localStorage for orders (commented out)
  - Falls back to sample data when API fails
- **Impact**: Dashboard shows stale/incorrect data

#### WaiterPage.tsx
- Uses `useOrderContext` and `useTableStore`
- Both are broken (see above)
- **Impact**: Waiters can't track real orders

#### KitchenPage.tsx
- Would use OrderContext (broken)
- **Impact**: Kitchen can't see real orders

#### CashierPage.tsx  
- Uses OrderContext (broken)
- Uses FinanceContext (broken)
- **Impact**: Payments not tracked correctly

#### FinancePage.tsx & ExpensePage.tsx
- Use FinanceContext (broken)
- **Impact**: Financial reports are wrong

#### AttendancePage / Robot pages
- No context files found - likely using in-memory state
- **Impact**: Data lost on refresh

---

## 🎯 Root Cause Analysis

1. **MenuContext works** because it was built correctly from the start
2. **Other contexts were built with localStorage** as a temporary solution
3. **Backend API exists** for some entities (tables, waiter-calls, menu-items)
4. **Backend API missing** for others (orders, finance, attendance, robots)
5. **Inconsistent patterns**: Some use Context API, some use Zustand stores
6. **No documentation** about which storage method to use where

---

## 🔧 Fix Strategy

### Phase 1: Backend API Completion (Days 1-2)
**Priority**: Must complete before frontend fixes

1. **Create Missing Mongoose Schemas** in `server.js`:
   - `OrderSchema` (already exists, needs endpoints)
   - `FinanceTransactionSchema` 
   - `AttendanceSchema`
   - `RobotSchema` (optional)
   - `ExpenseSchema` (or merge with FinanceTransaction)

2. **Implement Missing API Endpoints**:
   - `/api/orders` (GET, POST, PUT, DELETE)
   - `/api/finance/transactions` (GET, POST, DELETE)
   - `/api/finance/summary` (GET)
   - `/api/attendance` (GET, POST)
   - `/api/attendance/today` (GET)
   - `/api/robots` (GET, POST, PUT) - if needed
   - `/api/kitchen/orders` (alias to /api/orders?status=pending)
   - `/api/cashier/pending` (alias to /api/orders?status=ready)

### Phase 2: Frontend Context Migration (Days 3-4)
**Follow MenuContext.tsx pattern for each broken context**

#### Fix OrderContext.tsx
```typescript
// REMOVE: All localStorage code
// ADD: 
- useEffect(() => fetchOrders(), []) on mount
- fetchOrders() calls GET /api/orders
- addOrder() calls POST /api/orders
- updateOrderStatus() calls PUT /api/orders/:id
- deleteOrder() calls DELETE /api/orders/:id
- Poll every 5 seconds for real-time updates
```

#### Fix FinanceContext.tsx
```typescript
// REMOVE: Sample data, all localStorage code
// ADD:
- useEffect(() => fetchTransactions(), []) on mount
- fetchTransactions() calls GET /api/finance/transactions
- addTransaction() calls POST /api/finance/transactions
- deleteTransaction() calls DELETE /api/finance/transactions/:id
- Poll every 5 seconds
```

#### Fix tableStore.ts
```typescript
// REMOVE: All localStorage references
// KEEP: Existing API calls for tables and waiter-calls
// FIX: Make ALL mutations go through API first, then update local state
// PATTERN: Optimistic updates with API confirmation
```

#### Fix robotStore.ts (if needed)
```typescript
// ADD: API integration similar to MenuContext
// OR: Keep in-memory if robots are demo-only feature
```

### Phase 3: Testing & Verification (Day 5)
1. Test each section:
   - Add data
   - Hard refresh (Ctrl+F5)
   - Verify data persists
   - Test on different device/browser
   - Verify cross-device sync

2. Test scenarios:
   - Create order → refresh → order still exists
   - Add expense → refresh → expense still exists  
   - Create table → refresh → table still exists
   - Waiter call → refresh → call status preserved

---

## 📝 Implementation Order (Priority)

### 🔴 CRITICAL (Week 1)
1. **OrderContext** - Core business logic
2. **FinanceContext** - Financial data integrity
3. **tableStore** - Fix race conditions

### 🟡 HIGH (Week 2)
4. **Dashboard pages** - Remove localStorage fallbacks
5. **AttendanceContext** - Create new (if needed)
6. **ExpenseContext** - Merge with Finance or separate

### 🟢 MEDIUM (Week 3)
7. **robotStore** - If robots are real feature
8. **logoStore** - System settings
9. **AccountPage** - Profile data

---

## 🎓 Reference Pattern (MenuContext.tsx)

**This is the GOLD STANDARD to follow**:

```typescript
// 1. State management
const [items, setItems] = useState<MenuItem[]>([]);
const [loading, setLoading] = useState<boolean>(true);

// 2. Fetch from API on mount
const fetchItems = async () => {
  try {
    console.log('🔥 Fetching items from API:', API_ENDPOINTS.menuItems);
    const response = await axios.get(API_ENDPOINTS.menuItems);
    
    if (response.data.success) {
      const fetchedItems = response.data.data || [];
      console.log('✅ Loaded from MongoDB:', fetchedItems.length, 'items');
      setItems(fetchedItems);
    }
  } catch (error) {
    console.error('❌ Error fetching items:', error);
    setItems([]);
  } finally {
    setLoading(false);
  }
};

// 3. Load on mount + poll for updates
useEffect(() => {
  console.log('🚀 Component mounted - fetching from API');
  fetchItems();
  
  const interval = setInterval(fetchItems, 5000); // Poll every 5s
  return () => clearInterval(interval);
}, []);

// 4. CREATE: POST to API, then refresh
const addItem = async (item: MenuItem) => {
  try {
    const response = await axios.post(API_ENDPOINTS.menuItems, item);
    if (response.data.success) {
      await fetchItems(); // Refresh from server
    }
  } catch (error) {
    console.error('❌ Error adding item:', error);
    alert('Failed to add item. Please check your connection.');
  }
};

// 5. UPDATE: PUT to API, then refresh
const updateItem = async (id: string, updates: Partial<MenuItem>) => {
  try {
    const response = await axios.put(`${API_ENDPOINTS.menuItems}/${id}`, updates);
    if (response.data.success) {
      await fetchItems(); // Refresh from server
    }
  } catch (error) {
    console.error('❌ Error updating item:', error);
  }
};

// 6. DELETE: DELETE from API, then refresh
const deleteItem = async (id: string) => {
  try {
    const response = await axios.delete(`${API_ENDPOINTS.menuItems}/${id}`);
    if (response.data.success) {
      await fetchItems(); // Refresh from server
    }
  } catch (error) {
    console.error('❌ Error deleting item:', error);
  }
};
```

**Key Principles**:
- ✅ Single source of truth: MongoDB
- ✅ NO localStorage
- ✅ All mutations go through API
- ✅ Always refresh from server after mutations
- ✅ Polling for real-time updates (5 seconds)
- ✅ Proper error handling with user feedback
- ✅ Loading states for better UX

---

## 🚨 Critical Notes

1. **DO NOT** mix localStorage with API - causes race conditions
2. **DO NOT** use sample data in production contexts
3. **ALWAYS** refresh from server after mutations
4. **TEST** with hard refresh (Ctrl+F5) after every change
5. **VERIFY** data persists across devices/browsers

---

## 📦 Deliverables

### Backend Deliverables
- [ ] Order API endpoints (GET, POST, PUT, DELETE)
- [ ] Finance API endpoints (GET, POST, DELETE)
- [ ] Attendance API endpoints (GET, POST)
- [ ] Kitchen/Cashier alias endpoints
- [ ] MongoDB schemas for all entities
- [ ] Seed data for testing

### Frontend Deliverables  
- [ ] OrderContext refactored to use API
- [ ] FinanceContext refactored to use API
- [ ] tableStore fixed (remove localStorage races)
- [ ] AttendanceContext created (if needed)
- [ ] Dashboard pages updated (remove localStorage)
- [ ] All pages tested with hard refresh

### Testing Deliverables
- [ ] Unit tests for API endpoints
- [ ] Integration tests for contexts
- [ ] Manual test checklist completed
- [ ] Cross-device sync verified
- [ ] Data persistence verified

---

## 🎯 Success Criteria

✅ **Menu management**: Items persist after refresh (ALREADY WORKS)
✅ **Orders**: Orders persist after refresh  
✅ **Finance**: Transactions persist after refresh
✅ **Tables**: Table state persists after refresh
✅ **Waiter calls**: Calls persist after refresh
✅ **Dashboard**: Shows real-time data from MongoDB
✅ **Cross-device**: Changes sync across devices
✅ **No localStorage**: Only MenuContext pattern used

---

## 📞 Next Steps

1. **Confirm MongoDB connection**: Verify `MONGODB_URI` is set correctly in `.env`
2. **Start backend server**: Run `node server.js` (NOT mock-server.js)
3. **Implement Phase 1**: Complete missing API endpoints
4. **Implement Phase 2**: Migrate contexts one by one
5. **Test thoroughly**: Hard refresh after every change

---

**Generated**: $(Get-Date)
**Project**: ELOPIA Coffee - Restaurant Management System
**Status**: INVESTIGATION COMPLETE - READY FOR IMPLEMENTATION
