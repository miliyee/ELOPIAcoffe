// 🔥🔥🔥 FORCE FIX - GUARANTEED TO WORK 🔥🔥🔥
console.clear();
console.log('🔥🔥🔥 FORCE FIXING ORDERS 🔥🔥🔥\n');

// Get orders
const ordersStr = localStorage.getItem('restaurant-orders');
if (!ordersStr) {
  console.log('❌ No orders found!');
} else {
  const orders = JSON.parse(ordersStr);
  console.log('📦 Total orders:', orders.length);
  
  // Find ready orders
  const readyOrders = orders.filter(o => o.status === 'ready');
  console.log('📦 Ready orders:', readyOrders.length);
  
  if (readyOrders.length === 0) {
    console.log('❌ No ready orders to fix!');
  } else {
    console.log('\n📦 BEFORE:');
    readyOrders.forEach((o, i) => {
      console.log(`  ${i+1}. Order ${o.orderNumber}: "${o.tableNumber}"`);
    });
    
    // FORCE CHANGE each order
    console.log('\n🔧 FORCING CHANGES:');
    if (readyOrders[0]) {
      readyOrders[0].tableNumber = 'Table 1';
      console.log('  ✓ Order', readyOrders[0].orderNumber, '→ Table 1');
    }
    if (readyOrders[1]) {
      readyOrders[1].tableNumber = 'Table 2';
      console.log('  ✓ Order', readyOrders[1].orderNumber, '→ Table 2');
    }
    if (readyOrders[2]) {
      readyOrders[2].tableNumber = 'Table 3';
      console.log('  ✓ Order', readyOrders[2].orderNumber, '→ Table 3');
    }
    if (readyOrders[3]) {
      readyOrders[3].tableNumber = 'Table 4';
      console.log('  ✓ Order', readyOrders[3].orderNumber, '→ Table 4');
    }
    if (readyOrders[4]) {
      readyOrders[4].tableNumber = 'Table 5';
      console.log('  ✓ Order', readyOrders[4].orderNumber, '→ Table 5');
    }
    if (readyOrders[5]) {
      readyOrders[5].tableNumber = 'Table 6';
      console.log('  ✓ Order', readyOrders[5].orderNumber, '→ Table 6');
    }
    
    console.log('\n📦 AFTER:');
    readyOrders.forEach((o, i) => {
      console.log(`  ${i+1}. Order ${o.orderNumber}: "${o.tableNumber}"`);
    });
    
    // SAVE
    console.log('\n💾 Saving to localStorage...');
    localStorage.setItem('restaurant-orders', JSON.stringify(orders));
    console.log('✅ SAVED!');
    
    // Verify
    console.log('\n🔍 VERIFYING...');
    const verify = JSON.parse(localStorage.getItem('restaurant-orders'));
    const verifyReady = verify.filter(o => o.status === 'ready');
    verifyReady.forEach((o, i) => {
      console.log(`  ${i+1}. Order ${o.orderNumber}: "${o.tableNumber}"`);
    });
    
    console.log('\n🔄 Reloading in 2 seconds...');
    setTimeout(() => {
      console.log('🔄 RELOADING NOW!');
      location.reload();
    }, 2000);
  }
}
