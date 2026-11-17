#!/usr/bin/env node

/**
 * EMERGENCY FIX: Force specific orders to Kitchen 2
 * This script directly updates orders in production MongoDB to assign them to kitchen2
 */

const https = require('https');

const PRODUCTION_URL = 'https://elopiacoffe.onrender.com';

// Get list of orders that should be in Kitchen 2
// Based on waiter IDs for Kitchen 2: 6ada35e6a7ab8c0eccf0bac4, 6afb681afd0edfe767d7738c
const KITCHEN2_WAITER_IDS = [
  '6ada35e6a7ab8c0eccf0bac4',  // waiter user
  '6afb681afd0edfe767d7738c',  // Waiter Staff
  'test-waiter-456'             // Test Waiter Kitchen2
];

async function fetchOrders() {
  return new Promise((resolve, reject) => {
    https.get(`${PRODUCTION_URL}/api/orders`, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          resolve(response.data || []);
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', reject);
  });
}

async function forceOrderToKitchen2(orderId) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      orderId: orderId,
      kitchenId: 'kitchen2'
    });

    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(`${PRODUCTION_URL}/api/admin/force-order-kitchen`, options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          resolve(response);
        } catch (err) {
          reject(err);
        }
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function main() {
  console.log('🔥 EMERGENCY: Forcing orders to Kitchen 2...\n');

  // Fetch all orders
  console.log('📥 Fetching all orders from production...');
  const orders = await fetchOrders();
  console.log(`   Found ${orders.length} total orders\n`);

  // Filter orders created by Kitchen 2 waiters
  const kitchen2Orders = orders.filter(order => 
    KITCHEN2_WAITER_IDS.includes(order.createdBy)
  );

  console.log(`🎯 Found ${kitchen2Orders.length} orders created by Kitchen 2 waiters:`);
  kitchen2Orders.forEach(order => {
    console.log(`   - Order ${order.orderNumber || order.id} (createdBy: ${order.createdBy})`);
  });

  if (kitchen2Orders.length === 0) {
    console.log('\n⚠️  No orders found for Kitchen 2 waiters');
    console.log('   This means either:');
    console.log('   1. No orders have been created by Kitchen 2 waiters yet');
    console.log('   2. The waiter IDs in this script are incorrect\n');
    
    // Show all unique createdBy values
    const uniqueCreatedBy = [...new Set(orders.map(o => o.createdBy))];
    console.log('📊 All createdBy values in system:');
    uniqueCreatedBy.forEach(id => {
      const count = orders.filter(o => o.createdBy === id).length;
      console.log(`   - ${id}: ${count} orders`);
    });
    return;
  }

  console.log(`\n🚀 Forcing ${kitchen2Orders.length} orders to Kitchen 2...\n`);

  for (const order of kitchen2Orders) {
    try {
      const orderId = order._id || order.id;
      console.log(`   Processing order ${order.orderNumber}...`);
      const result = await forceOrderToKitchen2(orderId);
      
      if (result.success) {
        console.log(`   ✅ ${order.orderNumber} → Kitchen 2`);
      } else {
        console.log(`   ❌ Failed: ${result.error}`);
      }
    } catch (err) {
      console.log(`   ❌ Error: ${err.message}`);
    }
  }

  console.log(`\n✅ Done! ${kitchen2Orders.length} orders processed`);
  console.log('   Refresh Kitchen 2 page to see the changes\n');
}

main().catch(err => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
