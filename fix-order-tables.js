// 🔥 FIX ORDER TABLE ASSIGNMENTS
// Run this in browser console to distribute ready orders across all tables

console.log('\n\n🔧 FIXING ORDER TABLE ASSIGNMENTS\n');
console.log('═══════════════════════════════════════\n');

const orders = JSON.parse(localStorage.getItem('restaurant-orders') || '[]');
const readyOrders = orders.filter(o => o.status === 'ready');

console.log('📊 Current state:');
console.log('  - Total orders:', orders.length);
console.log('  - Ready orders:', readyOrders.length);

if (readyOrders.length === 0) {
  console.log('\n❌ No ready orders found! Mark some orders as ready in the kitchen first.\n');
} else {
  console.log('\n📦 Ready orders BEFORE fix:');
  readyOrders.forEach(o => {
    console.log(`  - Order #${o.orderNumber}: Table ${o.tableNumber}`);
  });

  // Distribute across tables 1-6
  const tableNumbers = ['Table 1', 'Table 2', 'Table 3', 'Table 4', 'Table 5', 'Table 6'];
  
  console.log('\n🔄 Reassigning tables...');
  readyOrders.forEach((order, index) => {
    const oldTable = order.tableNumber;
    const newTable = tableNumbers[index % 6];
    order.tableNumber = newTable;
    console.log(`  ✓ Order #${order.orderNumber}: "${oldTable}" → "${newTable}"`);
  });

  // Save back to localStorage
  localStorage.setItem('restaurant-orders', JSON.stringify(orders));
  
  console.log('\n✅ Orders updated!');
  console.log('\n📦 Ready orders AFTER fix:');
  readyOrders.forEach(o => {
    console.log(`  - Order #${o.orderNumber}: Table ${o.tableNumber}`);
  });
  
  console.log('\n🎯 Expected results:');
  console.log('  - Milion (Tables 1,2,3): Should see orders from Tables 1, 2, 3');
  console.log('  - Zeryehun (Tables 3,4,5): Should see orders from Tables 3, 4, 5');
  
  console.log('\n🔄 Reloading page...');
  setTimeout(() => location.reload(), 1000);
}

console.log('\n═══════════════════════════════════════\n');
