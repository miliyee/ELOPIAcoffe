// ═══════════════════════════════════════════════════════════
// 🔥 PASTE THIS ENTIRE SCRIPT IN BROWSER CONSOLE (F12)
// ═══════════════════════════════════════════════════════════

console.clear();
console.log('%c🔥 DIAGNOSTIC SCRIPT 🔥', 'background: red; color: white; font-size: 20px; padding: 10px;');

// 1. Get current waiter
const auth = JSON.parse(localStorage.getItem('restaurant-auth') || '{}');
const waiterId = auth.user?.id;
const waiterName = auth.user?.name;

console.log('\n%c👤 CURRENT WAITER', 'background: blue; color: white; font-size: 16px; padding: 5px;');
console.log('ID:', waiterId);
console.log('Name:', waiterName);

if (!waiterId) {
  console.log('%c❌ NO WAITER LOGGED IN!', 'background: red; color: white; padding: 5px;');
  console.log('Please login as a waiter first!');
} else {
  
  // 2. Get table assignments
  const assignments = JSON.parse(localStorage.getItem('waiter-table-assignments') || '{}');
  const myTables = assignments[waiterId] || [];
  
  console.log('\n%c🪑 TABLE ASSIGNMENTS', 'background: green; color: white; font-size: 16px; padding: 5px;');
  console.log('All assignments:', assignments);
  console.log(`My tables (${waiterId}):`, myTables);
  
  if (myTables.length === 0) {
    console.log('%c❌ NO TABLES ASSIGNED TO YOU!', 'background: red; color: white; padding: 5px;');
    console.log('\n💡 FIX: Run this command to assign tables:');
    console.log(`%clocalStorage.setItem('waiter-table-assignments', JSON.stringify({
  '${waiterId}': ['table-1', 'table-2', 'table-3']
})); location.reload();`, 'background: yellow; padding: 5px;');
  }
  
  // 3. Get tables
  const tableStore = JSON.parse(localStorage.getItem('restaurant-tables') || '{"tables":[]}');
  const tables = tableStore.tables || [];
  
  console.log('\n%c🪑 ALL TABLES', 'background: teal; color: white; font-size: 16px; padding: 5px;');
  console.log('Total:', tables.length);
  if (tables.length === 0) {
    console.log('%c❌ NO TABLES IN SYSTEM!', 'background: red; color: white; padding: 5px;');
    console.log('Go to Tables page and create tables!');
  } else {
    tables.forEach(t => {
      console.log(`  - Table #${t.number} (ID: ${t.id})`);
    });
  }
  
  // 4. Get ready orders
  const orders = JSON.parse(localStorage.getItem('restaurant-orders') || '[]');
  const readyOrders = orders.filter(o => o.status === 'ready');
  
  console.log('\n%c📦 READY ORDERS', 'background: orange; color: white; font-size: 16px; padding: 5px;');
  console.log('Total:', readyOrders.length);
  
  if (readyOrders.length === 0) {
    console.log('%c❌ NO READY ORDERS!', 'background: red; color: white; padding: 5px;');
    console.log('Go to kitchen page and mark an order as ready!');
  } else {
    readyOrders.forEach(o => {
      console.log(`\n  Order #${o.orderNumber}:`);
      console.log(`    - Table: "${o.tableNumber}"`);
      console.log(`    - ID: ${o.id}`);
    });
  }
  
  // 5. SIMULATE FILTERING
  if (myTables.length > 0 && tables.length > 0 && readyOrders.length > 0) {
    console.log('\n%c🎯 SIMULATING FILTER', 'background: purple; color: white; font-size: 16px; padding: 5px;');
    
    const myReadyOrders = readyOrders.filter(order => {
      const orderTableNumber = order.tableNumber;
      
      if (!orderTableNumber) {
        console.log(`\n  Order #${order.orderNumber}: ❌ No table number`);
        return false;
      }
      
      // Find table
      const table = tables.find(t => 
        t.number === orderTableNumber || 
        String(t.number) === String(orderTableNumber)
      );
      
      if (!table) {
        console.log(`\n  Order #${order.orderNumber}: ❌ Table "${orderTableNumber}" not found`);
        return false;
      }
      
      const isMyTable = myTables.includes(table.id);
      
      console.log(`\n  Order #${order.orderNumber}:`);
      console.log(`    - Table number: "${orderTableNumber}"`);
      console.log(`    - Found table ID: "${table.id}"`);
      console.log(`    - Is my table? ${isMyTable ? '✅ YES' : '❌ NO'}`);
      
      return isMyTable;
    });
    
    console.log('\n%c🎉 RESULT', 'background: green; color: white; font-size: 18px; padding: 10px;');
    console.log(`Should show ${myReadyOrders.length} of ${readyOrders.length} ready orders`);
    
    if (myReadyOrders.length > 0) {
      console.log('\n✅ THESE ORDERS SHOULD SHOW:');
      myReadyOrders.forEach(o => {
        console.log(`  ✅ Order #${o.orderNumber} - Table ${o.tableNumber}`);
      });
      console.log('\n%c✅ BANNER SHOULD APPEAR!', 'background: green; color: white; font-size: 16px; padding: 10px;');
    } else {
      console.log('\n❌ NO ORDERS SHOULD SHOW');
      console.log('\n%cREASON:', 'font-weight: bold; font-size: 14px;');
      
      if (myTables.length === 0) {
        console.log('  → No tables assigned to you');
        console.log('\n💡 FIX: Assign tables using command above');
      } else {
        console.log('  → Ready orders are for OTHER tables, not yours');
        console.log(`  → Your tables: ${myTables.join(', ')}`);
        console.log(`  → Ready order tables: ${readyOrders.map(o => o.tableNumber).join(', ')}`);
        console.log('\n💡 FIX OPTIONS:');
        console.log('  1. Create ready order for one of YOUR tables');
        console.log('  2. OR assign yourself to the tables that have ready orders');
        
        // Show which tables have ready orders
        const orderedTables = [...new Set(readyOrders.map(o => o.tableNumber))];
        console.log(`\n  Tables with ready orders: ${orderedTables.join(', ')}`);
        console.log('  To assign yourself to these tables, run:');
        console.log(`%clocalStorage.setItem('waiter-table-assignments', JSON.stringify({
  '${waiterId}': ${JSON.stringify(orderedTables.map(num => `table-${num}`))}
})); location.reload();`, 'background: yellow; padding: 5px;');
      }
    }
  }
}

console.log('\n\n%c✅ DIAGNOSTIC COMPLETE', 'background: green; color: white; font-size: 16px; padding: 10px;');
console.log('Copy this entire output and share it if the problem persists!\n\n');
