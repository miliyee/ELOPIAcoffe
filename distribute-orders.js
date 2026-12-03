// Run this in browser console on http://localhost:5173
const orders = JSON.parse(localStorage.getItem('restaurant-orders') || '[]');
console.log('Total orders:', orders.length);
console.log('Ready orders before:', orders.filter(o => o.status === 'ready').length);

const readyOrders = orders.filter(o => o.status === 'ready');
const tables = ['Table 1','Table 2','Table 3','Table 4','Table 5','Table 6'];

console.log('Distributing ready orders across tables:', tables);
readyOrders.forEach((order, index) => {
  const newTable = tables[index % 6];
  console.log(Order #:  -> );
  order.tableNumber = newTable;
});

localStorage.setItem('restaurant-orders', JSON.stringify(orders));
console.log('Updated orders saved. Reload the page to see changes.');
console.log('Ready orders after:', orders.filter(o => o.status === 'ready').length);
