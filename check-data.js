// Run this in browser console to check data
console.log('\n\n🔍 DATA CHECK SCRIPT\n');
console.log('═══════════════════════════════════════\n');

// Check tables
const tablesRaw = localStorage.getItem('restaurant-table-store');
const tablesAlt = localStorage.getItem('restaurant-tables');
console.log('1️⃣ TABLES DATA:');
console.log('  - restaurant-table-store:', tablesRaw ? 'EXISTS' : '❌ MISSING');
console.log('  - restaurant-tables:', tablesAlt ? 'EXISTS' : '❌ MISSING');

if (tablesRaw) {
  try {
    const parsed = JSON.parse(tablesRaw);
    const tables = parsed.tables || parsed;
    console.log('  - Total tables:', tables.length);
    tables.forEach(t => {
      console.log(`    • Table #${t.number} (ID: "${t.id}")`);
    });
  } catch (e) {
    console.log('  - ERROR parsing tables:', e.message);
  }
} else if (tablesAlt) {
  try {
    const tables = JSON.parse(tablesAlt);
    console.log('  - Total tables:', tables.length);
    tables.forEach(t => {
      console.log(`    • Table #${t.number} (ID: "${t.id}")`);
    });
  } catch (e) {
    console.log('  - ERROR parsing tables:', e.message);
  }
}

// Check orders
const ordersRaw = localStorage.getItem('restaurant-orders');
console.log('\n2️⃣ ORDERS DATA:');
console.log('  - restaurant-orders:', ordersRaw ? 'EXISTS' : '❌ MISSING');

if (ordersRaw) {
  try {
    const orders = JSON.parse(ordersRaw);
    console.log('  - Total orders:', orders.length);
    const readyOrders = orders.filter(o => o.status === 'ready');
    console.log('  - Ready orders:', readyOrders.length);
    readyOrders.forEach(o => {
      console.log(`    • Order #${o.orderNumber} - Table ${o.tableNumber}`);
    });
  } catch (e) {
    console.log('  - ERROR parsing orders:', e.message);
  }
}

// Check waiter assignments
const assignmentsRaw = localStorage.getItem('waiter-table-assignments');
console.log('\n3️⃣ WAITER ASSIGNMENTS:');
console.log('  - waiter-table-assignments:', assignmentsRaw ? 'EXISTS' : '❌ MISSING');

if (assignmentsRaw) {
  try {
    const assignments = JSON.parse(assignmentsRaw);
    console.log('  - Waiters:', Object.keys(assignments).length);
    Object.keys(assignments).forEach(waiterId => {
      console.log(`    • Waiter "${waiterId}": tables`, assignments[waiterId]);
    });
  } catch (e) {
    console.log('  - ERROR parsing assignments:', e.message);
  }
}

// Check current user
const authRaw = localStorage.getItem('restaurant-auth');
console.log('\n4️⃣ CURRENT USER:');
console.log('  - restaurant-auth:', authRaw ? 'EXISTS' : '❌ MISSING');

if (authRaw) {
  try {
    const auth = JSON.parse(authRaw);
    const user = auth.user || auth;
    console.log(`  - Logged in as: "${user.username}" (ID: "${user.id}")`);
    console.log(`  - Role: ${user.role}`);
  } catch (e) {
    console.log('  - ERROR parsing auth:', e.message);
  }
}

console.log('\n═══════════════════════════════════════\n');
console.log('✅ Check complete!\n');
