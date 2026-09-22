// 🔥 LOCAL FIX SCRIPT - Run with: node fix-orders-locally.js
// This will generate a bookmarklet you can click in your browser

console.log('\n🔥🔥🔥 ORDER TABLE FIX GENERATOR 🔥🔥🔥\n');
console.log('This script generates a bookmarklet that will fix your orders.\n');

const fixScript = `
javascript:(function(){
    console.clear();
    console.log('🔥 FIXING ORDERS...');
    
    const ordersStr = localStorage.getItem('restaurant-orders');
    if (!ordersStr) {
        alert('❌ No orders found!');
        return;
    }
    
    const orders = JSON.parse(ordersStr);
    const readyOrders = orders.filter(o => o.status === 'ready');
    
    console.log('📦 Found', readyOrders.length, 'ready orders');
    console.log('BEFORE:', readyOrders.map(o => o.orderNumber + ':' + o.tableNumber).join(', '));
    
    const tables = ['Table 1', 'Table 2', 'Table 3', 'Table 4', 'Table 5', 'Table 6'];
    readyOrders.forEach((o, i) => {
        o.tableNumber = tables[i % 6];
    });
    
    console.log('AFTER:', readyOrders.map(o => o.orderNumber + ':' + o.tableNumber).join(', '));
    
    localStorage.setItem('restaurant-orders', JSON.stringify(orders));
    
    alert('✅ Fixed ' + readyOrders.length + ' orders! Page will reload.');
    location.reload();
})();
`;

console.log('═══════════════════════════════════════════════════════════════\n');
console.log('📋 INSTRUCTIONS:\n');
console.log('1. Copy the ENTIRE line below (including "javascript:"):\n');
console.log(fixScript);
console.log('\n2. Open your waiter dashboard (http://localhost:5173/waiter)');
console.log('3. Paste the copied line into the browser address bar');
console.log('4. Press ENTER');
console.log('5. The page will reload with fixed orders!\n');
console.log('═══════════════════════════════════════════════════════════════\n');

// Also create a simpler version to paste in console
const consoleScript = `
// PASTE THIS IN BROWSER CONSOLE (F12)
(function(){
    const orders = JSON.parse(localStorage.getItem('restaurant-orders'));
    const readyOrders = orders.filter(o => o.status === 'ready');
    console.log('BEFORE:', readyOrders.map(o => o.orderNumber + ':' + o.tableNumber));
    const tables = ['Table 1', 'Table 2', 'Table 3', 'Table 4', 'Table 5', 'Table 6'];
    readyOrders.forEach((o, i) => { o.tableNumber = tables[i % 6]; });
    console.log('AFTER:', readyOrders.map(o => o.orderNumber + ':' + o.tableNumber));
    localStorage.setItem('restaurant-orders', JSON.stringify(orders));
    console.log('✅ SAVED!');
    location.reload();
})();
`;

console.log('🔧 ALTERNATIVE - Copy this and paste in browser console (F12):\n');
console.log(consoleScript);
console.log('\n═══════════════════════════════════════════════════════════════\n');
