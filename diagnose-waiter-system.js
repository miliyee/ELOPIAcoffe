const { MongoClient } = require('mongodb');

const uri = "mongodb+srv://ELOPIA:zeryehun102030@cluster0.ty0i0cb.mongodb.net/elopia-coffee";
const client = new MongoClient(uri);

async function diagnose() {
  try {
    await client.connect();
    console.log('Connected to MongoDB\n');
    
    const db = client.db('elopia-coffee');
    
    // 1. Check waiter users
    console.log('═══════════════════════════════════');
    console.log('1. WAITER USERS');
    console.log('═══════════════════════════════════');
    const waiters = await db.collection('users').find({ role: 'waiter' }).toArray();
    console.log(`Found ${waiters.length} waiters:`);
    waiters.forEach(w => {
      console.log(`  - ${w.username} (ID: ${w._id})`);
    });
    
    // 2. Check tables and their assignments
    console.log('\n═══════════════════════════════════');
    console.log('2. TABLES');
    console.log('═══════════════════════════════════');
    const tables = await db.collection('tables').find({}).toArray();
    console.log(`Found ${tables.length} tables:`);
    tables.forEach(t => {
      console.log(`  - Table ${t.tableNumber || t.number || 'UNNAMED'} (ID: ${t._id})`);
      console.log(`    Assigned Waiter: ${t.assignedWaiterId || 'UNASSIGNED'}`);
    });
    
    // 3. Check waiter assignments collection
    console.log('\n═══════════════════════════════════');
    console.log('3. WAITER ASSIGNMENTS');
    console.log('═══════════════════════════════════');
    const assignments = await db.collection('waiterAssignments').find({}).toArray();
    console.log(`Found ${assignments.length} assignments:`);
    assignments.forEach(a => {
      console.log(`  - Waiter: ${a.waiterId}`);
      console.log(`    Kitchen: ${a.kitchenId} (${a.kitchenName})`);
      console.log(`    Tables: ${JSON.stringify(a.tableIds)}`);
    });
    
    // 4. Check pending waiter calls
    console.log('\n═══════════════════════════════════');
    console.log('4. WAITER CALLS (PENDING)');
    console.log('═══════════════════════════════════');
    const calls = await db.collection('waitercalls').find({ 
      status: { $in: ['pending', 'accepted'] } 
    }).toArray();
    console.log(`Found ${calls.length} active calls:`);
    calls.forEach(c => {
      console.log(`  - Call ${c._id}`);
      console.log(`    Table: ${c.tableNumber || c.tableId}`);
      console.log(`    Assigned Waiter ID: ${c.assignedWaiterId || 'NONE'}`);
      console.log(`    Status: ${c.status}`);
      console.log(`    Created: ${c.createdAt}`);
    });
    
    // 5. Check ready orders
    console.log('\n═══════════════════════════════════');
    console.log('5. READY ORDERS');
    console.log('═══════════════════════════════════');
    const readyOrders = await db.collection('orders').find({ status: 'ready' }).toArray();
    console.log(`Found ${readyOrders.length} ready orders:`);
    readyOrders.forEach(o => {
      console.log(`  - Order ${o.orderNumber} (ID: ${o._id})`);
      console.log(`    Table: ${o.tableNumber}`);
      console.log(`    Created By: ${o.createdBy}`);
      console.log(`    Status: ${o.status}`);
      console.log(`    Kitchen: ${o.assignedKitchen}`);
    });
    
    // 6. Summary
    console.log('\n═══════════════════════════════════');
    console.log('DIAGNOSIS SUMMARY');
    console.log('═══════════════════════════════════');
    console.log(`✓ ${waiters.length} waiter users exist`);
    console.log(`✓ ${tables.length} tables exist`);
    
    const assignedTables = tables.filter(t => t.assignedWaiterId && t.assignedWaiterId !== 'UNASSIGNED');
    console.log(`${assignedTables.length > 0 ? '✓' : '✗'} ${assignedTables.length}/${tables.length} tables have waiter assignments`);
    
    console.log(`${assignments.length > 0 ? '✓' : '✗'} ${assignments.length} waiter-kitchen assignments exist`);
    console.log(`✓ ${calls.length} active waiter calls`);
    console.log(`✓ ${readyOrders.length} ready orders`);
    
    console.log('\n🔴 CRITICAL ISSUES:');
    if (assignedTables.length === 0) {
      console.log('  - NO tables have assigned waiters!');
      console.log('  - Waiter calls will NOT route to any waiter');
      console.log('  - Fix: Go to Admin → Tables → Waiters Assignment and assign waiters to tables');
    }
    if (assignments.length === 0) {
      console.log('  - NO waiter-kitchen assignments exist!');
      console.log('  - Orders may not route to correct kitchen');
      console.log('  - Fix: Assign waiters to kitchens in admin panel');
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

diagnose();
