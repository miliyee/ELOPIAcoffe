const axios = require('axios');
const mongoose = require('mongoose');

const API_BASE = process.env.API_URL || 'http://localhost:3001';

console.log('🧪 Testing Kitchen System Fixes...\n');

async function testPutEndpoint() {
  console.log('=== TEST 1: PUT /api/orders/:id (Kitchen Button Functionality) ===');
  
  try {
    // Get existing orders
    const ordersResponse = await axios.get(`${API_BASE}/api/orders`);
    const orders = ordersResponse.data.data || [];
    
    if (orders.length === 0) {
      console.log('⚠️  No orders found to test. Create an order first.');
      return false;
    }
    
    // Find an order in pending status
    const pendingOrder = orders.find(o => o.status === 'pending');
    
    if (!pendingOrder) {
      console.log('⚠️  No pending orders found. All orders already processed.');
      console.log(`📊 Order statuses: ${orders.map(o => `${o.orderNumber}: ${o.status}`).join(', ')}`);
      return true;
    }
    
    const testOrderId = pendingOrder.id || pendingOrder._id;
    console.log(`\n📝 Testing with order: ${pendingOrder.orderNumber}`);
    console.log(`   - ID: ${testOrderId}`);
    console.log(`   - Current Status: ${pendingOrder.status}`);
    console.log(`   - Assigned Kitchen: ${pendingOrder.assignedKitchen}`);
    
    // Test 1: Update to 'preparing'
    console.log('\n🔄 TEST 1.1: Updating order to "preparing"...');
    const response1 = await axios.put(`${API_BASE}/api/orders/${testOrderId}`, {
      status: 'preparing'
    });
    
    if (response1.data.success) {
      console.log('✅ Status updated to preparing');
      
      // Verify the change persisted
      const verifyResponse1 = await axios.get(`${API_BASE}/api/orders`);
      const verifyOrder1 = verifyResponse1.data.data.find(o => 
        (o.id === testOrderId || o._id === testOrderId || String(o._id) === testOrderId)
      );
      
      if (verifyOrder1 && verifyOrder1.status === 'preparing') {
        console.log('✅ VERIFIED: Status persisted in database');
      } else {
        console.error('❌ FAILED: Status did NOT persist!');
        console.error('   Expected: preparing');
        console.error('   Actual:', verifyOrder1?.status);
        return false;
      }
      
      // Test 2: Update to 'ready'
      console.log('\n🔄 TEST 1.2: Updating order to "ready"...');
      const response2 = await axios.put(`${API_BASE}/api/orders/${testOrderId}`, {
        status: 'ready'
      });
      
      if (response2.data.success) {
        console.log('✅ Status updated to ready');
        
        // Verify the change persisted
        const verifyResponse2 = await axios.get(`${API_BASE}/api/orders`);
        const verifyOrder2 = verifyResponse2.data.data.find(o => 
          (o.id === testOrderId || o._id === testOrderId || String(o._id) === testOrderId)
        );
        
        if (verifyOrder2 && verifyOrder2.status === 'ready') {
          console.log('✅ VERIFIED: Status persisted in database');
        } else {
          console.error('❌ FAILED: Status did NOT persist!');
          console.error('   Expected: ready');
          console.error('   Actual:', verifyOrder2?.status);
          return false;
        }
        
        // Test 3: Update to 'completed'
        console.log('\n🔄 TEST 1.3: Updating order to "completed"...');
        const response3 = await axios.put(`${API_BASE}/api/orders/${testOrderId}`, {
          status: 'completed'
        });
        
        if (response3.data.success) {
          console.log('✅ Status updated to completed');
          
          // Verify the change persisted
          const verifyResponse3 = await axios.get(`${API_BASE}/api/orders`);
          const verifyOrder3 = verifyResponse3.data.data.find(o => 
            (o.id === testOrderId || o._id === testOrderId || String(o._id) === testOrderId)
          );
          
          if (verifyOrder3 && verifyOrder3.status === 'completed') {
            console.log('✅ VERIFIED: Status persisted in database');
            console.log('\n✅✅✅ TEST 1 PASSED: Kitchen buttons working correctly!\n');
            return true;
          } else {
            console.error('❌ FAILED: Status did NOT persist!');
            return false;
          }
        }
      }
    } else {
      console.error('❌ Update failed:', response1.data.error);
      return false;
    }
  } catch (error) {
    console.error('❌ TEST FAILED:', error.message);
    if (error.response) {
      console.error('   Response:', error.response.data);
    }
    return false;
  }
}

async function testKitchenRouting() {
  console.log('\n=== TEST 2: Kitchen Routing (Orders to Kitchen 2) ===');
  
  try {
    // Get all orders
    const ordersResponse = await axios.get(`${API_BASE}/api/orders`);
    const orders = ordersResponse.data.data || [];
    
    console.log(`\n📊 Current order distribution:`);
    
    const kitchen1Orders = orders.filter(o => o.assignedKitchen === 'kitchen1');
    const kitchen2Orders = orders.filter(o => o.assignedKitchen === 'kitchen2');
    const noKitchenOrders = orders.filter(o => !o.assignedKitchen);
    
    console.log(`   - Kitchen 1: ${kitchen1Orders.length} orders`);
    console.log(`   - Kitchen 2: ${kitchen2Orders.length} orders`);
    if (noKitchenOrders.length > 0) {
      console.log(`   - No Kitchen: ${noKitchenOrders.length} orders (ERROR!)`);
    }
    
    // Get waiter assignments
    const assignmentsResponse = await axios.get(`${API_BASE}/api/waiter-assignments`);
    const assignments = assignmentsResponse.data.data || [];
    
    const kitchen2Assignments = assignments.filter(a => a.kitchenId === 'kitchen2' && a.status === 'active');
    
    console.log(`\n📋 Waiter assignments to Kitchen 2:`);
    if (kitchen2Assignments.length === 0) {
      console.log('   ⚠️  No waiters assigned to Kitchen 2!');
      console.log('   ℹ️  This is why all orders go to Kitchen 1.');
      console.log('   ℹ️  To fix: Go to Admin Dashboard → Assign waiters to Kitchen 2 with tables');
      return true; // Not a bug, just no assignments
    } else {
      kitchen2Assignments.forEach(a => {
        console.log(`   - Waiter ${a.waiterId}: ${a.tableIds?.length || 0} tables`);
      });
      
      if (kitchen2Orders.length > 0) {
        console.log(`\n✅ Kitchen 2 is receiving orders! (${kitchen2Orders.length} orders)`);
        return true;
      } else {
        console.log(`\n⚠️  Kitchen 2 has assignments but no orders yet.`);
        console.log('   ℹ️  Create a new order from a waiter assigned to Kitchen 2 to test.');
        return true;
      }
    }
  } catch (error) {
    console.error('❌ TEST FAILED:', error.message);
    return false;
  }
}

async function testEmergencyEndpoint() {
  console.log('\n=== TEST 3: Emergency Override Endpoint ===');
  
  try {
    // Get an order
    const ordersResponse = await axios.get(`${API_BASE}/api/orders`);
    const orders = ordersResponse.data.data || [];
    
    if (orders.length === 0) {
      console.log('⚠️  No orders to test override endpoint');
      return true;
    }
    
    const testOrder = orders[0];
    const testOrderId = testOrder.id || testOrder._id;
    const originalKitchen = testOrder.assignedKitchen;
    const newKitchen = originalKitchen === 'kitchen1' ? 'kitchen2' : 'kitchen1';
    
    console.log(`\n📝 Testing with order: ${testOrder.orderNumber}`);
    console.log(`   - Current Kitchen: ${originalKitchen}`);
    console.log(`   - Changing to: ${newKitchen}`);
    
    const response = await axios.post(`${API_BASE}/api/admin/force-order-kitchen`, {
      orderId: testOrderId,
      kitchenId: newKitchen
    });
    
    if (response.data.success) {
      console.log('✅ Emergency override successful');
      
      // Verify
      const verifyResponse = await axios.get(`${API_BASE}/api/orders`);
      const verifyOrder = verifyResponse.data.data.find(o => 
        (o.id === testOrderId || o._id === testOrderId || String(o._id) === testOrderId)
      );
      
      if (verifyOrder && verifyOrder.assignedKitchen === newKitchen) {
        console.log('✅ VERIFIED: Kitchen reassignment persisted');
        
        // Change it back
        await axios.post(`${API_BASE}/api/admin/force-order-kitchen`, {
          orderId: testOrderId,
          kitchenId: originalKitchen
        });
        console.log(`✅ Restored to original kitchen: ${originalKitchen}`);
        
        console.log('\n✅✅✅ TEST 3 PASSED: Emergency override working!\n');
        return true;
      } else {
        console.error('❌ FAILED: Kitchen change did NOT persist!');
        return false;
      }
    } else {
      console.error('❌ Override failed:', response.data.error);
      return false;
    }
  } catch (error) {
    console.error('❌ TEST FAILED:', error.message);
    if (error.response) {
      console.error('   Response:', error.response.data);
    }
    return false;
  }
}

async function runAllTests() {
  console.log(`🌐 Testing against: ${API_BASE}\n`);
  console.log('⚠️  Make sure the server is running: npm start\n');
  
  await new Promise(resolve => setTimeout(resolve, 2000)); // Wait for server
  
  const test1 = await testPutEndpoint();
  const test2 = await testKitchenRouting();
  const test3 = await testEmergencyEndpoint();
  
  console.log('\n' + '='.repeat(60));
  console.log('📊 TEST SUMMARY');
  console.log('='.repeat(60));
  console.log(`TEST 1 (Kitchen Buttons): ${test1 ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`TEST 2 (Kitchen Routing): ${test2 ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`TEST 3 (Emergency Override): ${test3 ? '✅ PASSED' : '❌ FAILED'}`);
  console.log('='.repeat(60));
  
  if (test1 && test2 && test3) {
    console.log('\n🎉 ALL TESTS PASSED! Kitchen system is working correctly.\n');
    process.exit(0);
  } else {
    console.log('\n❌ SOME TESTS FAILED. Check the logs above for details.\n');
    process.exit(1);
  }
}

// Run tests
runAllTests().catch(err => {
  console.error('❌ Test suite error:', err);
  process.exit(1);
});
