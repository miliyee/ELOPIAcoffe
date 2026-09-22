// =====================================================
// 🔥 PASTE THIS IN BROWSER CONSOLE (F12)
// =====================================================
// This will show EVERYTHING about your current state
// =====================================================

console.clear();
console.log('%c🔥 ULTRA AGGRESSIVE DEBUG STARTED 🔥', 'background: red; color: white; font-size: 20px; padding: 10px;');
console.log('\n');

// 1. Current User
console.log('%c👤 CURRENT USER:', 'background: blue; color: white; font-size: 16px; padding: 5px;');
const auth = JSON.parse(localStorage.getItem('restaurant-auth') || '{}');
console.log('User ID:', auth.user?.id);
console.log('User Name:', auth.user?.name);
console.log('User Role:', auth.user?.role);
console.log('\n');

// 2. Table Assignments
console.log('%c🪑 TABLE ASSIGNMENTS:', 'background: green; color: white; font-size: 16px; padding: 5px;');
const assignments = JSON.parse(localStorage.getItem('waiter-table-assignments') || '{}');
console.log('All assignments:', assignments);
if (auth.user?.id) {
  const myTables = assignments[auth.user.id] || [];
  console.log(`My tables (${auth.user.id}):`, myTables);
  if (myTables.length === 0) {
    console.log('%c⚠️ NO TABLES ASSIGNED TO YOU!', 'background: orange; color: white; padding: 5px;');
  }
}
console.log('\n');

// 3. All Orders
console.log('%c🍽️ ALL ORDERS:', 'background: purple; color: white; font-size: 16px; padding: 5px;');
const orders = JSON.parse(localStorage.getItem('restaurant-orders') || '[]');
console.log('Total orders:', orders.length);

const byStatus = {
  pending: orders.filter(o => o.status === 'pending').length,
  preparing: orders.filter(o => o.status === 'preparing').length,
  ready: orders.filter(o => o.status === 'ready').length,
  completed: orders.filter(o => o.status === 'completed').length,
  paid: orders.filter(o => o.status === 'paid').length,
};
console.table(byStatus);

const readyOrders = orders.filter(o => o.status === 'ready');
if (readyOrders.length > 0) {
  console.log('%c📦 READY ORDERS:', 'background: orange; color: white; padding: 5px;');
  readyOrders.forEach(order => {
    console.log(`\nOrder #${order.orderNumber}:`);
    console.log('  - ID:', order.id);
    console.log('  - Table Number:', order.tableNumber);
    console.log('  - Status:', order.status);
    console.log('  - Created:', order.createdAt);
    console.log('  - Items:', order.items?.length || 0);
  });
} else {
  console.log('%c⚠️ NO READY ORDERS!', 'background: orange; color: white; padding: 5px;');
  console.log('Create a ready order to test!');
}
console.log('\n');

// 4. All Tables
console.log('%c🪑 ALL TABLES:', 'background: teal; color: white; font-size: 16px; padding: 5px;');
const tableStore = JSON.parse(localStorage.getItem('restaurant-tables') || '{"tables":[]}');
const tables = tableStore.tables || [];
console.log('Total tables:', tables.length);
if (tables.length > 0) {
  console.log('\nTable details:');
  tables.forEach(table => {
    console.log(`  - Table #${table.number} (ID: ${table.id}) - Status: ${table.status}`);
  });
} else {
  console.log('%c⚠️ NO TABLES FOUND!', 'background: orange; color: white; padding: 5px;');
  console.log('Go to Tables page and create tables!');
}
console.log('\n');

// 5. Simulate Filtering
console.log('%c🎯 SIMULATING FILTER:', 'background: darkblue; color: white; font-size: 16px; padding: 5px;');
if (auth.user?.id && readyOrders.length > 0 && tables.length > 0) {
  const waiterId = auth.user.id;
  const myTables = assignments[waiterId] || [];
  
  console.log('My waiter ID:', waiterId);
  console.log('My assigned table IDs:', myTables);
  console.log('\nChecking each ready order:\n');
  
  const myReadyOrders = readyOrders.filter(order => {
    console.log(`Order #${order.orderNumber}:`);
    console.log(`  - Order table number: "${order.tableNumber}"`);
    
    if (!order.tableNumber) {
      console.log('  ❌ NO TABLE NUMBER');
      return false;
    }
    
    const table = tables.find(t => 
      t.number === order.tableNumber || 
      String(t.number) === String(order.tableNumber)
    );
    
    if (!table) {
      console.log('  ❌ TABLE NOT FOUND');
      console.log('  Available table numbers:', tables.map(t => t.number));
      return false;
    }
    
    console.log(`  - Found table #${table.number} (ID: ${table.id})`);
    
    const isMyTable = myTables.includes(table.id);
    console.log(`  - Is my table? ${isMyTable ? '✅ YES' : '❌ NO'}`);
    console.log('');
    
    return isMyTable;
  });
  
  console.log('%c🎉 RESULT:', 'background: green; color: white; font-size: 14px; padding: 5px;');
  console.log(`Should show ${myReadyOrders.length} of ${readyOrders.length} ready orders`);
  
  if (myReadyOrders.length > 0) {
    console.log('\n✅ THESE ORDERS SHOULD SHOW:');
    myReadyOrders.forEach(o => {
      console.log(`  - Order #${o.orderNumber} - Table ${o.tableNumber}`);
    });
  } else {
    console.log('\n⚠️ NO ORDERS SHOULD SHOW');
    if (myTables.length === 0) {
      console.log('REASON: No tables assigned to you');
      console.log('\nFIX: Run this command:');
      console.log(`localStorage.setItem('waiter-table-assignments', JSON.stringify({ '${waiterId}': ['table-1', 'table-2', 'table-3'] })); location.reload();`);
    } else {
      console.log('REASON: Ready orders are for OTHER tables, not yours');
    }
  }
} else {
  console.log('⚠️ Cannot simulate - missing data');
  if (!auth.user?.id) console.log('  - No user logged in');
  if (readyOrders.length === 0) console.log('  - No ready orders');
  if (tables.length === 0) console.log('  - No tables');
}

console.log('\n\n%c✅ DEBUG COMPLETE', 'background: green; color: white; font-size: 16px; padding: 10px;');
console.log('\n💡 If the simulation says orders SHOULD show but they DON\'t:');
console.log('   - Check the WaiterPage console logs (scroll up)');
console.log('   - Make sure the page refreshed after the fix');
console.log('   - Share this output with the developer\n\n');
