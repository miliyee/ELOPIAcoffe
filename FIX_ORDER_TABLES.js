// ================================================================
// PASTE THIS IN BROWSER CONSOLE TO FIX ORDER TABLE NUMBERS
// ================================================================

console.log('🔧 Fixing order table numbers...');

const orders = JSON.parse(localStorage.getItem('restaurant-orders') || '[]');
console.log(`Found ${orders.length} orders`);

const readyOrders = orders.filter(o => o.status === 'ready');
console.log(`${readyOrders.length} are ready`);

if (readyOrders.length === 0) {
  console.log('❌ No ready orders to fix');
} else {
  // Assign orders to different tables in rotation
  const tables = ['Table 1', 'Table 2', 'Table 3', 'Table 4', 'Table 5', 'Table 6'];
  
  readyOrders.forEach((order, index) => {
    const newTable = tables[index % tables.length];
    const oldTable = order.tableNumber;
    order.tableNumber = newTable;
    console.log(`✅ Order ${order.orderNumber}: "${oldTable}" → "${newTable}"`);
  });
  
  localStorage.setItem('restaurant-orders', JSON.stringify(orders));
  console.log('✅ Orders updated! Refreshing page...');
  
  setTimeout(() => location.reload(), 1000);
}
