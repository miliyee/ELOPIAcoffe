// EMERGENCY KITCHEN SYSTEM DIAGNOSTIC
// Purpose: Identify exact field mismatches causing kitchen routing and button issues

require('dotenv').config();
const mongoose = require('mongoose');

const DB_PASSWORD = process.env.DB_PASSWORD || '';
const MONGODB_URI = process.env.MONGODB_URI 
  ? process.env.MONGODB_URI.replace('<db_password>', DB_PASSWORD)
  : 'mongodb://localhost:27017/elopia-coffee';

console.log('🔍 EMERGENCY DIAGNOSTIC: Kitchen System');
console.log('=' .repeat(80));
console.log('Connecting to MongoDB...');
console.log('URI:', MONGODB_URI.includes('mongodb.net') ? 'MongoDB Atlas' : 'Local MongoDB');
console.log('=' .repeat(80));
console.log('');

// Define schemas (matching server.js)
const userSchema = new mongoose.Schema({
  username: String,
  password: String,
  firstName: String,
  lastName: String,
  role: String,
  status: String,
  createdAt: Date
});

const orderSchema = new mongoose.Schema({
  id: String,
  orderNumber: String,
  tableId: String,
  tableNumber: String,
  items: Array,
  totalAmount: Number,
  status: String,
  priority: String,
  createdBy: String,
  notes: String,
  assignedKitchen: String,
  createdAt: Date
});

const waiterAssignmentSchema = new mongoose.Schema({
  waiterId: String,
  waiterName: String,
  tableIds: [String],
  assignedAt: Date,
  assignedBy: String,
  shift: String,
  status: String,
  kitchenId: String,
  createdAt: Date,
  updatedAt: Date
});

const User = mongoose.model('User', userSchema);
const Order = mongoose.model('Order', orderSchema);
const WaiterAssignment = mongoose.model('WaiterAssignment', waiterAssignmentSchema);

async function runDiagnostics() {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log('✅ MongoDB connected successfully\n');

    // ===== 1. QUERY ALL ORDERS =====
    console.log('📋 SECTION 1: ALL ORDERS');
    console.log('=' .repeat(80));
    const orders = await Order.find({}).sort({ createdAt: -1 });
    console.log(`Total orders: ${orders.length}\n`);
    
    console.log('┌─────────────────────────┬──────────────┬─────────────────────────┬─────────────┬────────────┐');
    console.log('│ _id                     │ orderNumber  │ createdBy               │ assignedKit │ status     │');
    console.log('├─────────────────────────┼──────────────┼─────────────────────────┼─────────────┼────────────┤');
    orders.forEach(order => {
      const id = order._id.toString().substring(0, 24);
      const orderNum = (order.orderNumber || 'N/A').padEnd(12);
      const createdBy = (order.createdBy || 'NULL').substring(0, 24).padEnd(24);
      const kitchen = (order.assignedKitchen || 'NULL').padEnd(11);
      const status = (order.status || 'N/A').padEnd(10);
      console.log(`│ ${id} │ ${orderNum} │ ${createdBy} │ ${kitchen} │ ${status} │`);
    });
    console.log('└─────────────────────────┴──────────────┴─────────────────────────┴─────────────┴────────────┘');
    console.log('');

    // ===== 2. QUERY ALL WAITER ASSIGNMENTS =====
    console.log('👤 SECTION 2: ALL WAITER ASSIGNMENTS');
    console.log('=' .repeat(80));
    const assignments = await WaiterAssignment.find({});
    console.log(`Total assignments: ${assignments.length}\n`);
    
    console.log('┌─────────────────────────┬─────────────────────────┬──────────────────┬──────────────┬────────────┐');
    console.log('│ _id                     │ waiterId                │ waiterName       │ kitchenId    │ status     │');
    console.log('├─────────────────────────┼─────────────────────────┼──────────────────┼──────────────┼────────────┤');
    assignments.forEach(assignment => {
      const id = assignment._id.toString().substring(0, 24);
      const waiterId = (assignment.waiterId || 'NULL').substring(0, 24).padEnd(24);
      const name = (assignment.waiterName || 'N/A').substring(0, 16).padEnd(16);
      const kitchen = (assignment.kitchenId || 'NULL').padEnd(12);
      const status = (assignment.status || 'N/A').padEnd(10);
      console.log(`│ ${id} │ ${waiterId} │ ${name} │ ${kitchen} │ ${status} │`);
      if (assignment.tableIds && assignment.tableIds.length > 0) {
        console.log(`│   └─ Tables: ${assignment.tableIds.join(', ')}`);
      }
    });
    console.log('└─────────────────────────┴─────────────────────────┴──────────────────┴──────────────┴────────────┘');
    console.log('');

    // ===== 3. QUERY ALL WAITER USERS =====
    console.log('🧑‍💼 SECTION 3: ALL USERS WITH role="waiter"');
    console.log('=' .repeat(80));
    const waiters = await User.find({ role: 'waiter' });
    console.log(`Total waiters: ${waiters.length}\n`);
    
    console.log('┌─────────────────────────┬──────────────┬──────────────┬──────────────┐');
    console.log('│ _id                     │ username     │ firstName    │ lastName     │');
    console.log('├─────────────────────────┼──────────────┼──────────────┼──────────────┤');
    waiters.forEach(waiter => {
      const id = waiter._id.toString().substring(0, 24);
      const username = (waiter.username || 'N/A').substring(0, 12).padEnd(12);
      const firstName = (waiter.firstName || 'N/A').substring(0, 12).padEnd(12);
      const lastName = (waiter.lastName || 'N/A').substring(0, 12).padEnd(12);
      console.log(`│ ${id} │ ${username} │ ${firstName} │ ${lastName} │`);
    });
    console.log('└─────────────────────────┴──────────────┴──────────────┴──────────────┘');
    console.log('');

    // ===== 4. STUCK ORDER FULL DOCUMENT (Kitchen2) =====
    console.log('🔍 SECTION 4: STUCK ORDER (ID: 6afb07d42d869114c2587b2e)');
    console.log('=' .repeat(80));
    try {
      const stuckOrder = await Order.findById('6afb07d42d869114c2587b2e');
      if (stuckOrder) {
        console.log('FULL DOCUMENT:');
        console.log(JSON.stringify(stuckOrder.toObject(), null, 2));
      } else {
        console.log('⚠️  Order not found with ID: 6afb07d42d869114c2587b2e');
        console.log('Searching by custom id field...');
        const stuckOrder2 = await Order.findOne({ id: '6afb07d42d869114c2587b2e' });
        if (stuckOrder2) {
          console.log('FULL DOCUMENT (found by custom id):');
          console.log(JSON.stringify(stuckOrder2.toObject(), null, 2));
        } else {
          console.log('⚠️  Order not found by custom id either');
        }
      }
    } catch (err) {
      console.log('❌ Error fetching stuck order:', err.message);
    }
    console.log('');

    // ===== 5. TEST getWaiterKitchenAssignment LOGIC =====
    console.log('🧪 SECTION 5: TEST getWaiterKitchenAssignment LOGIC');
    console.log('=' .repeat(80));
    
    // Simulate the function from server.js
    async function getWaiterKitchenAssignment(waiterId, tableNumber, tableId) {
      console.log(`[TEST] Input: waiterId="${waiterId}", tableNumber="${tableNumber}", tableId="${tableId}"`);
      
      // Try exact match
      let assignment = await WaiterAssignment.findOne({ 
        waiterId: waiterId, 
        status: 'active' 
      });
      console.log(`[TEST] Exact waiterId match: ${assignment ? 'FOUND' : 'NOT FOUND'}`);
      if (assignment) {
        console.log(`[TEST] Result: kitchenId="${assignment.kitchenId}", tableIds=[${assignment.tableIds.join(', ')}]`);
        return assignment.kitchenId;
      }

      // Try MongoDB ObjectId match
      if (mongoose.Types.ObjectId.isValid(waiterId)) {
        assignment = await WaiterAssignment.findOne({ 
          waiterId: new mongoose.Types.ObjectId(waiterId).toString(), 
          status: 'active' 
        });
        console.log(`[TEST] ObjectId string match: ${assignment ? 'FOUND' : 'NOT FOUND'}`);
        if (assignment) {
          console.log(`[TEST] Result: kitchenId="${assignment.kitchenId}", tableIds=[${assignment.tableIds.join(', ')}]`);
          return assignment.kitchenId;
        }
      }

      // Try by table if provided
      if (tableNumber || tableId) {
        const tableQuery = { status: 'active' };
        if (tableNumber) {
          tableQuery.tableIds = `table-${tableNumber}`;
        } else if (tableId) {
          tableQuery.tableIds = tableId;
        }
        assignment = await WaiterAssignment.findOne(tableQuery);
        console.log(`[TEST] Table match (${tableNumber || tableId}): ${assignment ? 'FOUND' : 'NOT FOUND'}`);
        if (assignment) {
          console.log(`[TEST] Result: kitchenId="${assignment.kitchenId}", waiterId="${assignment.waiterId}"`);
          return assignment.kitchenId;
        }
      }

      console.log(`[TEST] No match found - would default to kitchen1`);
      return null;
    }

    // Test with sample data from actual orders
    if (orders.length > 0 && waiters.length > 0) {
      console.log('\nTest Case 1: Real order createdBy value');
      const sampleOrder = orders[0];
      await getWaiterKitchenAssignment(sampleOrder.createdBy, sampleOrder.tableNumber, sampleOrder.tableId);
      
      console.log('\n' + '-'.repeat(80));
      console.log('Test Case 2: Real waiter _id value');
      const sampleWaiter = waiters[0];
      await getWaiterKitchenAssignment(sampleWaiter._id.toString(), '1', 'table-1');
      
      console.log('\n' + '-'.repeat(80));
      console.log('Test Case 3: Real assignment waiterId value');
      if (assignments.length > 0) {
        const sampleAssignment = assignments[0];
        await getWaiterKitchenAssignment(sampleAssignment.waiterId, null, sampleAssignment.tableIds[0]);
      }
    }
    console.log('');

    // ===== 6. IDENTIFY MISMATCHES =====
    console.log('🚨 SECTION 6: FIELD MISMATCH ANALYSIS');
    console.log('=' .repeat(80));
    
    // Collect all unique values
    const userIds = new Set(waiters.map(w => w._id.toString()));
    const orderCreatedByValues = new Set(orders.map(o => o.createdBy).filter(Boolean));
    const assignmentWaiterIds = new Set(assignments.map(a => a.waiterId).filter(Boolean));
    
    console.log('\n📊 UNIQUE VALUES COMPARISON:');
    console.log('');
    console.log('User._id values (from Users collection):');
    userIds.forEach(id => console.log(`  - ${id}`));
    console.log('');
    console.log('Order.createdBy values (from Orders collection):');
    orderCreatedByValues.forEach(id => console.log(`  - ${id}`));
    console.log('');
    console.log('WaiterAssignment.waiterId values (from WaiterAssignments collection):');
    assignmentWaiterIds.forEach(id => console.log(`  - ${id}`));
    console.log('');

    // Cross-reference analysis
    console.log('🔍 CROSS-REFERENCE ANALYSIS:');
    console.log('');
    
    // Check which Order.createdBy values exist in User._id
    console.log('1. Order.createdBy → User._id matching:');
    orderCreatedByValues.forEach(createdBy => {
      const exists = userIds.has(createdBy);
      console.log(`   ${exists ? '✅' : '❌'} "${createdBy}" ${exists ? 'FOUND' : 'NOT FOUND'} in User._id`);
    });
    console.log('');

    // Check which Order.createdBy values exist in WaiterAssignment.waiterId
    console.log('2. Order.createdBy → WaiterAssignment.waiterId matching:');
    orderCreatedByValues.forEach(createdBy => {
      const exists = assignmentWaiterIds.has(createdBy);
      console.log(`   ${exists ? '✅' : '❌'} "${createdBy}" ${exists ? 'FOUND' : 'NOT FOUND'} in WaiterAssignment.waiterId`);
    });
    console.log('');

    // Check which WaiterAssignment.waiterId values exist in User._id
    console.log('3. WaiterAssignment.waiterId → User._id matching:');
    assignmentWaiterIds.forEach(waiterId => {
      const exists = userIds.has(waiterId);
      console.log(`   ${exists ? '✅' : '❌'} "${waiterId}" ${exists ? 'FOUND' : 'NOT FOUND'} in User._id`);
    });
    console.log('');

    // ===== 7. KITCHEN ROUTING ISSUES =====
    console.log('🍳 SECTION 7: KITCHEN ROUTING ANALYSIS');
    console.log('=' .repeat(80));
    
    const kitchen1Orders = orders.filter(o => o.assignedKitchen === 'kitchen1');
    const kitchen2Orders = orders.filter(o => o.assignedKitchen === 'kitchen2');
    const nullKitchenOrders = orders.filter(o => !o.assignedKitchen);
    
    console.log(`Kitchen1 orders: ${kitchen1Orders.length}`);
    console.log(`Kitchen2 orders: ${kitchen2Orders.length}`);
    console.log(`NULL/undefined assignedKitchen: ${nullKitchenOrders.length}`);
    console.log('');
    
    if (kitchen2Orders.length === 0) {
      console.log('⚠️  ISSUE (a): NO ORDERS ROUTING TO KITCHEN2');
      console.log('   Probable causes:');
      console.log('   - No active WaiterAssignments with kitchenId="kitchen2"');
      console.log('   - Order.createdBy values don\'t match WaiterAssignment.waiterId values');
      console.log('   - getWaiterKitchenAssignment() failing to find assignments');
    }
    console.log('');

    // ===== 8. BUTTON STATUS UPDATE ISSUES =====
    console.log('🔘 SECTION 8: STATUS UPDATE CAPABILITY ANALYSIS');
    console.log('=' .repeat(80));
    
    console.log('Checking orders in "pending" status (should show Start button):');
    const pendingOrders = orders.filter(o => o.status === 'pending');
    console.log(`Total pending orders: ${pendingOrders.length}`);
    pendingOrders.slice(0, 5).forEach(o => {
      console.log(`  - Order ${o.orderNumber}: status="${o.status}", assignedKitchen="${o.assignedKitchen || 'NULL'}"`);
    });
    console.log('');

    console.log('Checking orders in "preparing" status (should show Complete button):');
    const preparingOrders = orders.filter(o => o.status === 'preparing');
    console.log(`Total preparing orders: ${preparingOrders.length}`);
    preparingOrders.slice(0, 5).forEach(o => {
      console.log(`  - Order ${o.orderNumber}: status="${o.status}", assignedKitchen="${o.assignedKitchen || 'NULL'}"`);
    });
    console.log('');

    if (pendingOrders.length === 0 && preparingOrders.length === 0) {
      console.log('✅ No orders in pending/preparing state to test buttons with');
    } else {
      console.log('⚠️  ISSUE (b): If buttons not working, likely causes:');
      console.log('   - Frontend OrderContext updateOrderStatus() not calling API correctly');
      console.log('   - Server PUT /api/orders/:id endpoint not updating status in MongoDB');
      console.log('   - Frontend not re-fetching orders after status update');
    }

    console.log('');
    console.log('=' .repeat(80));
    console.log('✅ DIAGNOSTIC COMPLETE');
    console.log('=' .repeat(80));

  } catch (err) {
    console.error('❌ DIAGNOSTIC ERROR:', err);
    console.error(err.stack);
  } finally {
    await mongoose.connection.close();
    console.log('\n👋 MongoDB connection closed');
  }
}

// Run diagnostics
runDiagnostics().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
