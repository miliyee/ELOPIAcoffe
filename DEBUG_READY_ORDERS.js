// =====================================================
// 🔥 AGGRESSIVE DEBUG SCRIPT FOR READY ORDERS
// =====================================================
// Paste this into browser console on Waiter Dashboard

console.log('\n\n🔥 STARTING AGGRESSIVE DEBUG...\n');

// 1. Check localStorage
console.log('📦 LOCALSTORAGE DATA:');
const assignments = localStorage.getItem('waiter-table-assignments');
const ordersData = localStorage.getItem('restaurant-orders');
const dismissedIds = localStorage.getItem('dismissedReadyOrderIds');

console.log('- waiter-table-assignments:', assignments);
console.log('- restaurant-orders:', ordersData ? `${JSON.parse(ordersData).length} orders` : 'NONE');
console.log('- dismissedReadyOrderIds:', dismissedIds);

if (assignments) {
  const parsed = JSON.parse(assignments);
  console.log('- Parsed assignments:', parsed);
}

// 2. Check current user
console.log('\n👤 CURRENT USER:');
const authData = localStorage.getItem('restaurant-auth');
if (authData) {
  const auth = JSON.parse(authData);
  console.log('- User ID:', auth.user?.id);
  console.log('- User name:', auth.user?.name);
  console.log('- User role:', auth.user?.role);
} else {
  console.log('❌ NO AUTH DATA FOUND');
}

// 3. Check orders
console.log('\n🍽️ ORDERS IN LOCALSTORAGE:');
if (ordersData) {
  const orders = JSON.parse(ordersData);
  console.log('- Total orders:', orders.length);
  
  const readyOrders = orders.filter(o => o.status === 'ready');
  console.log('- Ready orders:', readyOrders.length);
  
  if (readyOrders.length > 0) {
    console.log('\n📋 READY ORDERS DETAILS:');
    readyOrders.forEach(order => {
      console.log(`  - Order #${order.orderNumber}:`);
      console.log(`    * Table Number: "${order.tableNumber}"`);
      console.log(`    * Table ID: "${order.tableId || 'MISSING'}"`);
      console.log(`    * Status: ${order.status}`);
      console.log(`    * Created: ${order.createdAt}`);
    });
  }
  
  console.log('\n📊 ALL ORDERS BY STATUS:');
  console.log('- Pending:', orders.filter(o => o.status === 'pending').length);
  console.log('- Preparing:', orders.filter(o => o.status === 'preparing').length);
  console.log('- Ready:', orders.filter(o => o.status === 'ready').length);
  console.log('- Completed:', orders.filter(o => o.status === 'completed').length);
  console.log('- Paid:', orders.filter(o => o.status === 'paid').length);
}

// 4. Check tables
console.log('\n🪑 TABLES (from tableStore):');
const tableStoreData = localStorage.getItem('restaurant-table-store');
if (tableStoreData) {
  const tableStore = JSON.parse(tableStoreData);
  console.log('- State:', tableStore.state);
  if (tableStore.state?.tables) {
    console.log('- Total tables:', tableStore.state.tables.length);
    console.log('\n📋 TABLE DETAILS:');
    tableStore.state.tables.forEach(table => {
      console.log(`  - Table:`, table);
    });
  }
} else {
  console.log('❌ NO TABLE STORE DATA');
}

// 5. Simulate filtering logic
console.log('\n🎯 SIMULATING FILTER LOGIC:');
if (authData && assignments && ordersData && tableStoreData) {
  const auth = JSON.parse(authData);
  const waiterId = auth.user?.id;
  const waiterAssignments = JSON.parse(assignments);
  const assignedTableIds = waiterAssignments[waiterId] || [];
  const orders = JSON.parse(ordersData);
  const tableStore = JSON.parse(tableStoreData);
  const tables = tableStore.state?.tables || [];
  
  console.log('- Waiter ID:', waiterId);
  console.log('- Assigned table IDs:', assignedTableIds);
  console.log('- Tables available:', tables.length);
  
  const readyOrders = orders.filter(o => o.status === 'ready');
  console.log('- Ready orders to filter:', readyOrders.length);
  
  const myReadyOrders = readyOrders.filter(order => {
    const orderTableNumber = order.tableNumber;
    console.log(`\n  Checking Order #${order.orderNumber}:`);
    console.log(`    - Order tableNumber: "${orderTableNumber}"`);
    
    if (!orderTableNumber) {
      console.log(`    ❌ NO TABLE NUMBER`);
      return false;
    }
    
    // Find table
    const table = tables.find(t => t.number === orderTableNumber || String(t.number) === String(orderTableNumber));
    
    if (!table) {
      console.log(`    ❌ TABLE NOT FOUND`);
      console.log(`    Available table numbers:`, tables.map(t => t.number));
      return false;
    }
    
    console.log(`    - Found table ID: "${table.id}"`);
    console.log(`    - Table number: "${table.number}"`);
    
    const isMyTable = assignedTableIds.includes(table.id);
    console.log(`    - Is my table?`, isMyTable ? '✅ YES' : '❌ NO');
    console.log(`    - My assigned IDs:`, assignedTableIds);
    
    return isMyTable;
  });
  
  console.log('\n🎉 FILTER RESULT:');
  console.log(`- My ready orders: ${myReadyOrders.length} of ${readyOrders.length}`);
  if (myReadyOrders.length > 0) {
    console.log('- Orders that should show:');
    myReadyOrders.forEach(o => {
      console.log(`  ✅ Order #${o.orderNumber} - Table ${o.tableNumber}`);
    });
  } else {
    console.log('❌ NO ORDERS SHOULD SHOW FOR THIS WAITER');
  }
}

console.log('\n\n✅ DEBUG COMPLETE\n');
console.log('💡 TIP: If "My ready orders: 0" but there are ready orders,');
console.log('   check table assignments or table number matching.\n\n');
