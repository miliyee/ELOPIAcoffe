# MongoDB Integration Plan - ELOPIA Coffee Restaurant Management System

## Executive Summary

**Current State**: The application has PARTIAL MongoDB integration:
- ✅ **ALREADY CONNECTED**: Users, Menu Items, Tables, Waiter Calls, Orders, Finance Transactions, Attendance, Robots, Waiter Notifications
- ❌ **MISSING**: Expenses tracking, Settings/Configuration, Table assignments (waiter-to-table mapping), Customer feedback, Notifications management
- ⚠️ **HYBRID STATE**: Some features use API + localStorage fallbacks, causing data synchronization issues

**Target State**: Professional, production-ready MongoDB integration across ALL sections with:
- Complete data persistence in MongoDB Atlas
- Real-time synchronization across devices
- Proper schema validation and indexing
- Transaction support for critical operations
- No localStorage dependencies (API-only data flow)

**Sections Requiring Work**:
1. Expense Management (currently uses FinanceContext but needs dedicated schema)
2. Waiter-Table Assignments (currently in localStorage only)
3. Customer Feedback (referenced but not implemented)
4. Settings/Configuration (system preferences, business settings)
5. Dashboard Analytics (needs aggregation pipelines)
6. Notification Management (improve existing implementation)

---

## Implementation Plan

### **1. Add Missing MongoDB Schemas to server.js**

**What**: Create comprehensive Mongoose schemas for all missing features with proper validation, indexes, and timestamps.

**Files to Modify**:
- `server.js` (lines 1-500 - schema definitions section)

**Schemas to Add**:

a) **Expense Schema** (separate from FinanceTransaction for better categorization):
```javascript
const expenseSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  category: { type: String, required: true, enum: ['Supplies', 'Utilities', 'Rent', 'Staff', 'Maintenance', 'Equipment', 'Marketing', 'Transportation', 'Other'] },
  description: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'completed'], default: 'pending' },
  approvedBy: String,
  approvedAt: Date,
  receipt: String, // URL or base64
  notes: String,
  createdBy: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});
expenseSchema.index({ createdAt: -1 });
expenseSchema.index({ category: 1, status: 1 });
```

b) **Waiter Assignment Schema**:
```javascript
const waiterAssignmentSchema = new mongoose.Schema({
  waiterId: { type: String, required: true, index: true },
  waiterName: String,
  tableIds: [String],
  assignedAt: { type: Date, default: Date.now },
  assignedBy: String,
  shift: String,
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});
waiterAssignmentSchema.index({ waiterId: 1, status: 1 });
```

c) **Customer Feedback Schema**:
```javascript
const customerFeedbackSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  tableNumber: String,
  orderId: String,
  rating: { type: Number, required: true, min: 1, max: 5 },
  foodQuality: Number,
  serviceQuality: Number,
  cleanliness: Number,
  comment: String,
  category: { type: String, enum: ['excellent', 'good', 'average', 'poor'] },
  status: { type: String, enum: ['new', 'reviewed', 'resolved'], default: 'new' },
  reviewedBy: String,
  reviewedAt: Date,
  createdAt: { type: Date, default: Date.now }
});
customerFeedbackSchema.index({ createdAt: -1 });
customerFeedbackSchema.index({ rating: -1 });
customerFeedbackSchema.index({ status: 1 });
```

d) **System Settings Schema**:
```javascript
const settingsSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: mongoose.Schema.Types.Mixed,
  category: { type: String, enum: ['general', 'payment', 'notification', 'kitchen', 'menu', 'system'], default: 'general' },
  dataType: { type: String, enum: ['string', 'number', 'boolean', 'json'], default: 'string' },
  description: String,
  isPublic: { type: Boolean, default: false }, // Can be accessed without auth
  updatedBy: String,
  updatedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});
settingsSchema.index({ category: 1 });
```

e) **Notification Schema** (enhanced version):
```javascript
const notificationSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  userId: String, // Target user (null = broadcast)
  userRole: String, // Target role (null = specific user)
  type: { type: String, enum: ['order-ready', 'table-call', 'kitchen-alert', 'system', 'payment', 'customer-feedback'], required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  data: mongoose.Schema.Types.Mixed, // Additional context data
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  status: { type: String, enum: ['unread', 'read', 'dismissed'], default: 'unread' },
  readAt: Date,
  dismissedAt: Date,
  expiresAt: Date,
  createdAt: { type: Date, default: Date.now }
});
notificationSchema.index({ userId: 1, status: 1, createdAt: -1 });
notificationSchema.index({ userRole: 1, status: 1, createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }); // For TTL index
```

**Verification**: Run `node server.js` and check console for schema creation messages. Test with `curl http://localhost:3001/health` - should show `database: connected`.

---

### **2. Create API Endpoints for New Schemas**

**What**: Add REST API endpoints following the existing pattern in server.js for all new schemas.

**Files to Modify**:
- `server.js` (lines 500-1500 - endpoint definitions)

**Endpoints to Add**:

a) **Expense Endpoints**:
- `GET /api/expenses` - Get all expenses (with filtering by category, status, date range)
- `POST /api/expenses` - Create new expense
- `PUT /api/expenses/:id` - Update expense
- `PUT /api/expenses/:id/approve` - Approve expense (admin/finance only)
- `PUT /api/expenses/:id/reject` - Reject expense
- `DELETE /api/expenses/:id` - Delete expense
- `GET /api/expenses/summary` - Get expense analytics (total by category, monthly trends)

b) **Waiter Assignment Endpoints**:
- `GET /api/waiter-assignments` - Get all assignments
- `GET /api/waiter-assignments/:waiterId` - Get assignments for specific waiter
- `POST /api/waiter-assignments` - Create/update assignment
- `DELETE /api/waiter-assignments/:waiterId` - Clear waiter assignments

c) **Customer Feedback Endpoints**:
- `GET /api/customer-feedback` - Get all feedback (with filtering)
- `POST /api/customer-feedback` - Submit feedback
- `PUT /api/customer-feedback/:id` - Mark as reviewed
- `DELETE /api/customer-feedback/:id` - Delete feedback
- `GET /api/customer-feedback/stats` - Get feedback statistics

d) **Settings Endpoints**:
- `GET /api/settings` - Get all settings (or by category)
- `GET /api/settings/:key` - Get specific setting
- `PUT /api/settings/:key` - Update setting
- `POST /api/settings` - Create new setting

e) **Notification Endpoints**:
- `GET /api/notifications` - Get notifications for current user
- `POST /api/notifications` - Create notification
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/:id/dismiss` - Dismiss notification
- `DELETE /api/notifications/:id` - Delete notification

**Verification**: Test each endpoint with curl or Postman:
```bash
curl http://localhost:3001/api/expenses
curl -X POST http://localhost:3001/api/expenses -H "Content-Type: application/json" -d '{"category":"Supplies","description":"Test","amount":100,"createdBy":"admin"}'
```

---

### **3. Create Frontend Context for Expenses**

**What**: Create ExpenseContext similar to FinanceContext for expense management.

**Files to Create**:
- `packages/frontend/src/contexts/ExpenseContext.tsx`

**Implementation**:
```typescript
export interface Expense {
  id: string;
  category: string;
  description: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  approvedBy?: string;
  approvedAt?: Date;
  receipt?: string;
  notes?: string;
  createdBy: string;
  createdAt: Date;
}

interface ExpenseContextType {
  expenses: Expense[];
  loading: boolean;
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
  updateExpense: (id: string, updates: Partial<Expense>) => Promise<void>;
  approveExpense: (id: string) => Promise<void>;
  rejectExpense: (id: string) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  getExpensesByCategory: (category: string) => Expense[];
  getTotalExpenses: () => number;
}

// Poll API every 5 seconds, no localStorage
```

**Files to Modify**:
- `packages/frontend/src/pages/ExpensePage.tsx` - Update to use ExpenseContext instead of FinanceContext
- Update API_ENDPOINTS in `packages/frontend/src/config/api.ts` to include expense endpoints

**Verification**: Run `npm run dev -w frontend`, navigate to Expense page, add/delete expenses, refresh page - data should persist.

---

### **4. Implement Waiter Assignment API Integration**

**What**: Replace localStorage-based waiter-table assignments with MongoDB API.

**Files to Modify**:
- `packages/frontend/src/store/tableStore.ts` (remove localStorage, add API calls)
- `packages/frontend/src/pages/TablesPage.tsx` (if it manages assignments)

**Changes Required**:
1. Add `assignTableToWaiter` API method that POSTs to `/api/waiter-assignments`
2. Load assignments from API on mount: `GET /api/waiter-assignments`
3. Remove all `localStorage.getItem/setItem` calls related to `restaurant-waiter-assignments`
4. Update `OrderContext.tsx` to fetch waiter assignments from API instead of localStorage

**Code Pattern**:
```typescript
// In tableStore.ts
assignTableToWaiter: async (tableId: string, waiterId: string) => {
  try {
    const response = await fetch(`${API_ENDPOINTS.base}/api/waiter-assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ waiterId, tableIds: [tableId], status: 'active' })
    });
    if (response.ok) {
      // Refresh from API
      await fetchAssignments();
    }
  } catch (error) {
    console.error('Failed to assign table:', error);
  }
}
```

**Verification**: Assign tables to waiters, restart browser, assignments should persist. Orders marked "ready" should create notifications for correct waiter.

---

### **5. Add Dashboard Analytics with MongoDB Aggregation**

**What**: Create aggregation endpoints for dashboard statistics and charts.

**Files to Modify**:
- `server.js` - Add aggregation endpoints

**Endpoints to Add**:

a) **Dashboard Summary**:
```javascript
// GET /api/dashboard/summary
{
  todaySales: Number,
  todayOrders: Number,
  todayCustomers: Number,
  activeOrders: Number,
  pendingWaiterCalls: Number,
  kitchenQueueLength: Number,
  averageOrderValue: Number,
  popularItems: Array<{itemId, itemName, orderCount}>,
  revenueByHour: Array<{hour, revenue}>,
  orderStatusBreakdown: {pending, preparing, ready, completed, paid}
}
```

b) **Finance Analytics**:
```javascript
// GET /api/finance/analytics?period=today|week|month
{
  totalRevenue: Number,
  totalExpenses: Number,
  netProfit: Number,
  totalVAT: Number,
  transactionCount: Number,
  averageTransactionValue: Number,
  revenueByCategory: Array,
  expensesByCategory: Array,
  dailyTrends: Array<{date, revenue, expenses}>
}
```

**Implementation** (in server.js):
```javascript
if (pathname === '/api/dashboard/summary' && req.method === 'GET') {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const [todayOrders, activeOrders, waiterCalls, todayRevenue] = await Promise.all([
      Order.countDocuments({ createdAt: { $gte: today } }),
      Order.countDocuments({ status: { $in: ['pending', 'preparing', 'ready'] } }),
      WaiterCall.countDocuments({ status: 'pending' }),
      FinanceTransaction.aggregate([
        { $match: { type: 'income', date: { $gte: today }, status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ])
    ]);
    
    const summary = {
      todaySales: todayRevenue[0]?.total || 0,
      todayOrders,
      activeOrders,
      pendingWaiterCalls: waiterCalls,
      // ... more aggregations
    };
    
    res.writeHead(200);
    res.end(JSON.stringify({ success: true, data: summary }));
  } catch (err) {
    // error handling
  }
}
```

**Files to Create**:
- `packages/frontend/src/contexts/DashboardContext.tsx` - Fetch and provide dashboard data

**Verification**: Navigate to Dashboard page, should display real-time statistics. Add new order, refresh dashboard, counter should update.

---

### **6. Implement Customer Feedback System**

**What**: Add customer feedback collection from QR menu and admin review interface.

**Files to Create**:
- `packages/frontend/src/components/FeedbackModal.tsx` - Customer feedback form
- `packages/frontend/src/pages/FeedbackManagementPage.tsx` - Admin review interface

**Files to Modify**:
- `packages/frontend/src/pages/CustomerMenuPage.tsx` - Add feedback button
- `server.js` - Add feedback endpoints (already planned in step 2)

**Features**:
1. Customer submits rating (1-5 stars) + optional comment after ordering
2. Admin/Manager views all feedback with filters (date, rating, status)
3. Admin can mark feedback as "reviewed" or "resolved"
4. Dashboard shows average rating and recent feedback

**Verification**: Submit feedback from customer menu, check admin feedback page, mark as reviewed.

---

### **7. Create System Settings Management**

**What**: Centralized settings management for business configuration.

**Files to Create**:
- `packages/frontend/src/pages/SettingsPage.tsx` - Settings UI
- `packages/frontend/src/contexts/SettingsContext.tsx` - Settings context

**Settings Categories**:
- **General**: Restaurant name, address, contact, opening hours
- **Payment**: VAT rate, accepted payment methods, currency
- **Notification**: Email/SMS settings, alert preferences
- **Kitchen**: Order display duration, auto-print settings
- **Menu**: Default image, category order
- **System**: Session timeout, backup schedule

**Default Settings to Seed**:
```javascript
const defaultSettings = [
  { key: 'restaurant.name', value: 'ELOPIA Coffee', category: 'general', dataType: 'string' },
  { key: 'payment.vatRate', value: 15, category: 'payment', dataType: 'number' },
  { key: 'payment.currency', value: 'ETB', category: 'payment', dataType: 'string' },
  { key: 'kitchen.displayDuration', value: 30, category: 'kitchen', dataType: 'number' },
  { key: 'notification.orderReadySound', value: true, category: 'notification', dataType: 'boolean' }
];
```

**Verification**: Change VAT rate in settings, create new order, verify VAT calculation uses new rate.

---

### **8. Remove All localStorage Dependencies**

**What**: Audit and remove all localStorage usage, replacing with API calls.

**Files to Modify** (search for `localStorage`):
- `packages/frontend/src/contexts/OrderContext.tsx` - Remove `order-status-overrides` localStorage
- `packages/frontend/src/store/tableStore.ts` - Already mostly done, verify no localStorage remains
- `packages/frontend/src/store/authStore.ts` - Remove auth token localStorage (use sessionStorage or API-only)
- Any other files with localStorage usage

**Pattern to Replace**:
```typescript
// BEFORE
const data = localStorage.getItem('key');

// AFTER
const response = await axios.get(API_ENDPOINTS.someEndpoint);
const data = response.data.data;
```

**Verification**: Open DevTools → Application → Local Storage → Should be empty except for auth tokens. Clear cache, refresh, all data should load from API.

---

### **9. Add MongoDB Indexes for Performance**

**What**: Add compound indexes for common query patterns.

**Files to Modify**:
- `server.js` - Add indexes after schema definitions

**Indexes to Add**:
```javascript
// After schema definitions, before model creation
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ tableNumber: 1, status: 1 });
orderSchema.index({ createdBy: 1, createdAt: -1 });

menuItemSchema.index({ categoryId: 1, isAvailable: 1 });
menuItemSchema.index({ name: 'text', description: 'text' }); // Text search

financeTransactionSchema.index({ type: 1, date: -1 });
financeTransactionSchema.index({ status: 1, date: -1 });

attendanceSchema.index({ employeeId: 1, date: -1 });
attendanceSchema.index({ date: -1, status: 1 });

waiterNotificationSchema.index({ waiterId: 1, status: 1, createdAt: -1 });

// TTL index for auto-deleting old notifications (30 days)
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
```

**Verification**: Connect to MongoDB Atlas, check Indexes tab for each collection. Run `db.collection.getIndexes()` in MongoDB shell.

---

### **10. Implement Transaction Support for Critical Operations**

**What**: Wrap multi-step operations (order payment, expense approval) in MongoDB transactions.

**Files to Modify**:
- `server.js` - Wrap critical endpoints in transactions

**Operations Requiring Transactions**:
1. **Order Payment**: Update order status → Create finance transaction → Update table status
2. **Expense Approval**: Update expense status → Create finance transaction → Notify user
3. **Order Deletion**: Delete order → Delete related notifications → Refund payment (if paid)

**Implementation Pattern**:
```javascript
// Order payment with transaction
if (pathname.startsWith('/api/orders/') && pathname.endsWith('/pay') && req.method === 'POST') {
  let body = '';
  req.on('data', chunk => body += chunk);
  req.on('end', async () => {
    const session = await mongoose.startSession();
    session.startTransaction();
    
    try {
      const orderId = pathname.split('/')[3];
      const { paymentMethod, amountPaid } = JSON.parse(body);
      
      // 1. Update order status
      const order = await Order.findByIdAndUpdate(
        orderId, 
        { status: 'paid' },
        { session, new: true }
      );
      
      // 2. Create finance transaction
      const transaction = new FinanceTransaction({
        type: 'income',
        category: 'Sales',
        amount: amountPaid,
        orderId: order._id,
        status: 'completed'
      });
      await transaction.save({ session });
      
      // 3. Update table status
      if (order.tableId) {
        await Table.findByIdAndUpdate(
          order.tableId,
          { status: 'available' },
          { session }
        );
      }
      
      await session.commitTransaction();
      
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: order }));
    } catch (error) {
      await session.abortTransaction();
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: error.message }));
    } finally {
      session.endSession();
    }
  });
}
```

**Verification**: Attempt payment, kill server mid-transaction, restart - either all changes applied or none (atomicity).

---

### **11. Add Data Validation and Error Handling**

**What**: Add Mongoose schema validation and improve API error responses.

**Files to Modify**:
- `server.js` - Add validation middleware and better error handling

**Validation Enhancements**:
```javascript
// Add to schemas
menuItemSchema.path('price').validate(function(value) {
  return value >= 0;
}, 'Price must be non-negative');

orderSchema.path('items').validate(function(items) {
  return items && items.length > 0;
}, 'Order must contain at least one item');

// Add global error handler
mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB error:', err);
  if (err.name === 'ValidationError') {
    // Log validation errors with details
    Object.values(err.errors).forEach(error => {
      console.error(`  - ${error.path}: ${error.message}`);
    });
  }
});

// Improve API error responses
const handleError = (res, error) => {
  console.error('API Error:', error);
  
  if (error.name === 'ValidationError') {
    res.writeHead(400);
    res.end(JSON.stringify({ 
      success: false, 
      error: 'Validation failed',
      details: Object.values(error.errors).map(e => ({ field: e.path, message: e.message }))
    }));
  } else if (error.name === 'CastError') {
    res.writeHead(400);
    res.end(JSON.stringify({ success: false, error: 'Invalid ID format' }));
  } else {
    res.writeHead(500);
    res.end(JSON.stringify({ success: false, error: error.message || 'Internal server error' }));
  }
};
```

**Verification**: Try creating order with empty items array, should get validation error. Try invalid MongoDB ID, should get "Invalid ID format" error.

---

### **12. Create Data Migration Script**

**What**: Script to migrate any existing localStorage data to MongoDB.

**Files to Create**:
- `scripts/migrate-to-mongodb.js` - Migration script

**Implementation**:
```javascript
const mongoose = require('mongoose');
require('dotenv').config();

async function migrate() {
  await mongoose.connect(process.env.MONGODB_URI);
  
  // Read mock data files if they exist
  const mockDataPath = path.join(__dirname, '..', '.mock-data');
  
  // Migrate tables, menu items, etc.
  // This is a one-time script for development
  
  console.log('Migration complete');
  process.exit(0);
}

migrate().catch(console.error);
```

**Verification**: Run `node scripts/migrate-to-mongodb.js`, check MongoDB Atlas for migrated data.

---

### **13. Add Real-time Updates with WebSocket (Optional Enhancement)**

**What**: Add Socket.io for real-time order status updates, waiter calls, etc.

**Files to Modify**:
- `server.js` - Add Socket.io setup
- `packages/frontend/src/services/socket.ts` - Create Socket.io client

**Implementation** (if time permits):
```javascript
// server.js
const socketIO = require('socket.io');
const io = socketIO(server, {
  cors: { origin: '*' }
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('subscribe:kitchen', () => {
    socket.join('kitchen');
  });
  
  socket.on('subscribe:waiter', (waiterId) => {
    socket.join(`waiter:${waiterId}`);
  });
});

// Emit events after order status changes
io.to('kitchen').emit('order:new', orderData);
io.to(`waiter:${waiterId}`).emit('order:ready', orderData);
```

**Note**: This is OPTIONAL - current polling approach (every 5 seconds) is acceptable for initial production deployment.

**Verification**: Open two browser windows, create order in one, should appear in kitchen page in other without refresh.

---

### **14. Update Environment Configuration**

**What**: Ensure .env file has all required MongoDB configuration.

**Files to Modify**:
- `.env` (check if exists, create if not)

**Required Variables**:
```env
# MongoDB Atlas Connection
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/elopia-coffee?retryWrites=true&w=majority
DB_PASSWORD=<password>

# Server Configuration
PORT=3001
NODE_ENV=production

# JWT Secrets (if implementing proper auth)
JWT_SECRET=<random-secure-string>
JWT_REFRESH_SECRET=<random-secure-string>

# Business Settings
VAT_RATE=15
CURRENCY=ETB
```

**Verification**: Check `.env` file exists and has valid MongoDB URI. Run `node server.js`, should connect successfully.

---

### **15. Final Testing and Documentation**

**What**: Comprehensive testing of all integrated features and update documentation.

**Testing Checklist**:
- [ ] User authentication works across sessions
- [ ] Menu items CRUD operations persist
- [ ] Table status updates in real-time
- [ ] Orders flow through entire lifecycle (pending → paid)
- [ ] Waiter calls persist and assign correctly
- [ ] Finance transactions calculate VAT correctly
- [ ] Expenses can be created, approved, and tracked
- [ ] Attendance records persist
- [ ] Dashboard shows accurate real-time statistics
- [ ] Multi-device sync works (open on 2 devices, changes appear on both)
- [ ] No console errors related to localStorage
- [ ] All API endpoints return proper error messages
- [ ] MongoDB indexes are created correctly

**Documentation to Update**:
- `README.md` - Update architecture section to mention MongoDB Atlas
- Create `MONGODB_SETUP.md` - Step-by-step MongoDB Atlas setup guide
- Create `API_DOCUMENTATION.md` - Document all API endpoints

**Verification**: Run through complete user flow: Login → Create Order → Kitchen prepares → Cashier processes payment → Finance records → Dashboard updates. All data should persist after browser refresh.

---

## Digest

### Files to Create (New)
| File | Purpose | Verification |
|------|---------|--------------|
| `packages/frontend/src/contexts/ExpenseContext.tsx` | Expense management context | Add expense, refresh, should persist |
| `packages/frontend/src/contexts/DashboardContext.tsx` | Dashboard analytics context | View dashboard, shows real data |
| `packages/frontend/src/contexts/SettingsContext.tsx` | System settings context | Change setting, persists after refresh |
| `packages/frontend/src/pages/FeedbackManagementPage.tsx` | Customer feedback admin UI | Submit feedback, appears in admin page |
| `packages/frontend/src/components/FeedbackModal.tsx` | Customer feedback form | Modal opens, submits successfully |
| `scripts/migrate-to-mongodb.js` | Data migration script | Run script, data appears in MongoDB |
| `MONGODB_SETUP.md` | MongoDB setup documentation | Follow guide, connects successfully |
| `API_DOCUMENTATION.md` | API endpoint documentation | Reference doc, endpoints work as described |

### Files to Modify (Existing)
| File | Lines to Change | What to Change | Current State | Target State | Verification |
|------|----------------|----------------|---------------|--------------|--------------|
| `server.js` | 50-200 | Add 5 new Mongoose schemas (Expense, WaiterAssignment, CustomerFeedback, Settings, Notification) | Has 9 schemas | Has 14 schemas | `node server.js` logs schema creation |
| `server.js` | 500-1500 | Add ~30 new API endpoints for new schemas | Has endpoints for existing 9 models | Complete REST API for all 14 models | `curl` tests return 200 OK |
| `packages/frontend/src/config/api.ts` | 30-60 | Add endpoint constants for new APIs | 9 endpoint groups | 14 endpoint groups | Import works, no TS errors |
| `packages/frontend/src/pages/ExpensePage.tsx` | 10-20 | Replace FinanceContext with ExpenseContext | Uses FinanceContext | Uses ExpenseContext | Page loads, CRUD works |
| `packages/frontend/src/contexts/OrderContext.tsx` | 140-180 | Remove localStorage overrides, API-only | Hybrid localStorage + API | Pure API | No localStorage in DevTools |
| `packages/frontend/src/store/tableStore.ts` | 60-100 | Add waiter assignment API integration | Some localStorage usage | Pure API | Assignments persist across devices |
| `packages/frontend/src/store/authStore.ts` | 20-40 | Remove localStorage for user data | Uses localStorage | Uses sessionStorage or API | Auth persists in session only |
| `packages/frontend/src/pages/CustomerMenuPage.tsx` | End of file | Add feedback button/modal | No feedback feature | Has feedback button | Button appears, modal works |
| `README.md` | Architecture section | Document MongoDB integration | Mentions PostgreSQL (outdated) | Mentions MongoDB Atlas | Accurate tech stack |
| `.env` | Entire file | Verify MongoDB configuration | Unknown | Has MONGODB_URI, DB_PASSWORD | Server connects to Atlas |

### Current Build & Test Commands
**Discovered from package.json**:
- **Build**: `npm run build` (builds frontend with Vite)
- **Start Server**: `npm start` or `node server.js`
- **Dev Mode**: `npm run dev` (runs frontend + backend concurrently)
- **Frontend Dev**: `npm run dev -w frontend`
- **Test**: `npm test` (no tests configured yet)

**Verification for Each Item**:
1. After schema changes: `node server.js` → Check console logs for "✅ MongoDB connected"
2. After API changes: Test with `curl http://localhost:3001/api/<endpoint>` → Should return JSON
3. After frontend changes: `npm run dev -w frontend` → Open browser, test feature
4. Final verification: `npm run build && npm start` → Full production build works

### Current MongoDB State
**Already Integrated** (9 collections):
- ✅ Users (authentication, roles)
- ✅ MenuItems (menu management)
- ✅ Tables (table tracking)
- ✅ WaiterCalls (waiter request system)
- ✅ Orders (order management)
- ✅ FinanceTransactions (sales/income tracking)
- ✅ Attendance (employee check-in/out)
- ✅ Robots (robot status tracking)
- ✅ WaiterNotifications (order ready notifications)

**Missing / Needs Work** (5 additions):
- ❌ Expenses (separate from finance transactions)
- ❌ WaiterAssignments (waiter-to-table mapping)
- ❌ CustomerFeedback (customer reviews)
- ❌ Settings (system configuration)
- ❌ Notifications (general notification system)

### Integration Points Found
- **Frontend → Backend**: Uses Axios with `API_ENDPOINTS` from `config/api.ts`
- **Data Flow**: Contexts (React) → API calls (Axios) → server.js → Mongoose → MongoDB Atlas
- **Polling Strategy**: All contexts poll every 5 seconds for updates
- **Fallback Pattern**: Some contexts have localStorage fallbacks (to be removed)
- **Connection String**: From `.env` → `process.env.MONGODB_URI` with password replacement

### Major Changes Summary
1. **Backend**: Add 5 schemas + 30 endpoints (~500 lines of code)
2. **Frontend**: Create 3 contexts + 2 pages (~800 lines of code)
3. **Cleanup**: Remove localStorage dependencies (~200 lines to modify)
4. **Enhancement**: Add indexes, transactions, validation (~300 lines)
5. **Documentation**: Create guides and update README

**Total Estimated Changes**: ~1800 lines across 20 files

---

## Risk Assessment

**Low Risk**:
- Adding new schemas (doesn't affect existing features)
- Creating new contexts and pages (additive only)
- Adding indexes (performance improvement, no functional change)

**Medium Risk**:
- Removing localStorage dependencies (requires thorough testing)
- Modifying existing contexts (OrderContext, tableStore) - could break existing features

**High Risk**:
- Adding transactions (if implemented incorrectly, could cause data corruption)
- Changing authentication flow (could lock out users)

**Mitigation**:
- Test each change in isolation
- Keep database backups before major changes
- Use feature flags for new functionality
- Deploy to staging environment first

---

## Success Criteria

✅ **Integration Complete When**:
1. All 14 MongoDB collections exist with proper schemas
2. All sections have working CRUD operations via API
3. Zero localStorage usage for business data (auth tokens ok)
4. Dashboard displays real-time statistics from MongoDB
5. Multi-device synchronization works (changes on device A appear on device B within 5 seconds)
6. `npm run build && npm start` runs without errors
7. MongoDB Atlas shows all collections with data
8. All API endpoints return proper JSON responses with error handling

