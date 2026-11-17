const fs = require('fs');
const path = require('path');

console.log('🔧 Fixing kitchen system issues...');

const serverPath = path.join(__dirname, 'server.js');
let content = fs.readFileSync(serverPath, 'utf8');

// Fix 1: Replace PUT /api/orders/:id endpoint with ultra-aggressive version
const oldPutEndpoint = content.match(/\/\/ Update order\s+if \(pathname\.startsWith\('\/api\/orders\/'\) && req\.method === 'PUT'\)[\s\S]*?return;\s+\}/)[0];

if (oldPutEndpoint) {
  const newPutEndpoint = `// Update order
  if (pathname.startsWith('/api/orders/') && req.method === 'PUT') {
    const orderId = pathname.split('/')[3];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const updates = JSON.parse(body);
        console.log('=== [ORDERS-PUT] ===================================');
        console.log('[ORDERS-PUT] Incoming orderId:', orderId);
        console.log('[ORDERS-PUT] Updates:', JSON.stringify(updates));
        
        // ULTRA AGGRESSIVE: Try ALL possible ID lookup strategies
        let order = null;
        const strategies = [
          { name: 'id field exact match', query: async () => await Order.findOne({ id: orderId }) },
          { name: '_id ObjectId (if 24 hex chars)', query: async () => {
            if (orderId && orderId.length === 24 && /^[a-f0-9]+$/i.test(orderId)) {
              try {
                return await Order.findById(orderId);
              } catch (e) {
                console.log('[ORDERS-PUT] findById error:', e.message);
                return null;
              }
            }
            return null;
          }},
          { name: 'orderNumber match', query: async () => await Order.findOne({ orderNumber: orderId }) },
          { name: 'id string conversion', query: async () => await Order.findOne({ id: String(orderId) }) },
        ];
        
        for (const strategy of strategies) {
          console.log(\`[ORDERS-PUT] Trying strategy: \${strategy.name}\`);
          order = await strategy.query();
          if (order) {
            console.log(\`[ORDERS-PUT] FOUND with strategy: \${strategy.name}\`);
            console.log(\`[ORDERS-PUT] Order details: _id=\${order._id}, id=\${order.id}, orderNumber=\${order.orderNumber}\`);
            break;
          } else {
            console.log(\`[ORDERS-PUT] Strategy failed: \${strategy.name}\`);
          }
        }
        
        if (!order) {
          console.error('[ORDERS-PUT] Order NOT FOUND after ALL strategies');
          console.error('[ORDERS-PUT] Requested orderId:', orderId);
          
          // DIAGNOSTIC: List all orders in DB
          const allOrders = await Order.find({}).limit(5);
          console.log('[ORDERS-PUT] Sample orders in DB:');
          allOrders.forEach(o => {
            console.log(\`  - _id: \${o._id}, id: \${o.id}, orderNumber: \${o.orderNumber}, status: \${o.status}\`);
          });
          
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'Order not found' }));
          return;
        }
        
        console.log('[ORDERS-PUT] BEFORE UPDATE:');
        console.log('   - _id:', order._id);
        console.log('   - id:', order.id);
        console.log('   - status:', order.status);
        console.log('   - assignedKitchen:', order.assignedKitchen);
        
        // Apply updates
        Object.assign(order, updates);
        
        console.log('[ORDERS-PUT] AFTER UPDATE (before save):');
        console.log('   - status:', order.status);
        console.log('   - assignedKitchen:', order.assignedKitchen);
        
        // ULTRA AGGRESSIVE: Validate save operation
        const saveResult = await order.save();
        console.log('[ORDERS-PUT] SAVE SUCCESSFUL');
        console.log('[ORDERS-PUT] Saved document _id:', saveResult._id);
        console.log('[ORDERS-PUT] Saved document status:', saveResult.status);
        
        // VERIFY: Re-fetch the order to confirm persistence
        const verifyOrder = await Order.findById(order._id);
        console.log('[ORDERS-PUT] VERIFICATION - Re-fetched order status:', verifyOrder.status);
        
        if (verifyOrder.status !== updates.status && updates.status) {
          console.error('[ORDERS-PUT] CRITICAL: Status NOT persisted!');
          console.error('   - Expected:', updates.status);
          console.error('   - Actual:', verifyOrder.status);
        } else {
          console.log('[ORDERS-PUT] Status VERIFIED persisted correctly');
        }
        
        // Log status changes specifically
        if (updates.status) {
          console.log(\`[KITCHEN] Order \${orderId} status updated: \${updates.status} (Kitchen: \${order.assignedKitchen})\`);
        }
        
        console.log('=== [ORDERS-PUT] ===================================');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: saveResult }));
      } catch (err) {
        console.error('[ORDERS-PUT] EXCEPTION:', err);
        console.error('[ORDERS-PUT] Stack:', err.stack);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }`;
  
  content = content.replace(oldPutEndpoint, newPutEndpoint);
  console.log('✅ Fixed PUT /api/orders/:id endpoint');
} else {
  console.log('⚠️  Could not find PUT /api/orders/:id endpoint');
}

// Fix 2: Update getWaiterKitchenAssignment to properly match User._id with WaiterAssignment.waiterId
const oldKitchenAssignment = content.match(/async function getWaiterKitchenAssignment\([\s\S]*?^\s+\}/m)[0];

if (oldKitchenAssignment) {
  const newKitchenAssignment = `async function getWaiterKitchenAssignment(waiterId, tableNumber, tableId) {
    console.log(\`[KITCHEN-LOOKUP] Starting lookup for waiter: "\${waiterId}", table: \${tableNumber || tableId}\`);
    
    try {
      // ULTRA AGGRESSIVE: Try ALL possible ID formats for waiter
      const waiterLookupQueries = [];
      
      // Try as MongoDB ObjectId string (24 hex chars)
      if (waiterId && waiterId.length === 24 && /^[a-f0-9]+$/i.test(waiterId)) {
        waiterLookupQueries.push({ waiterId: waiterId });
        // Also try as ObjectId type
        try {
          const mongoose = require('mongoose');
          waiterLookupQueries.push({ waiterId: new mongoose.Types.ObjectId(waiterId) });
        } catch (e) {
          // Ignore if conversion fails
        }
      }
      
      // Try as-is (string)
      waiterLookupQueries.push({ waiterId: waiterId });
      waiterLookupQueries.push({ waiterId: String(waiterId) });
      
      console.log(\`[KITCHEN-LOOKUP] Trying \${waiterLookupQueries.length} waiter ID formats\`);
      
      let assignments = [];
      for (const query of waiterLookupQueries) {
        const found = await WaiterAssignment.find({ 
          ...query,
          status: 'active' 
        });
        if (found && found.length > 0) {
          assignments = found;
          console.log(\`[KITCHEN-LOOKUP] Found \${found.length} assignments with query:\`, JSON.stringify(query));
          break;
        } else {
          console.log(\`[KITCHEN-LOOKUP] No assignments found with query:\`, JSON.stringify(query));
        }
      }
      
      if (!assignments || assignments.length === 0) {
        console.log(\`[KITCHEN-LOOKUP] NO ACTIVE ASSIGNMENTS found for waiter "\${waiterId}" after trying all formats\`);
        console.log(\`[KITCHEN-LOOKUP] This order will DEFAULT TO kitchen1\`);
        return null;
      }
      
      console.log(\`[KITCHEN-LOOKUP] Found \${assignments.length} total assignments for waiter\`);
      assignments.forEach((a, i) => {
        console.log(\`  Assignment \${i+1}: Kitchen=\${a.kitchenId}, Tables=\${a.tableIds?.length || 0}\`);
      });
      
      // If tableId or tableNumber provided, find which kitchen this table belongs to
      if (tableId || tableNumber) {
        console.log(\`[KITCHEN-LOOKUP] Looking for table \${tableNumber || tableId} in assignments...\`);
        
        for (const assignment of assignments) {
          if (assignment.tableIds && assignment.tableIds.length > 0) {
            // Check if table ID matches directly (convert both to string for comparison)
            if (tableId) {
              const foundMatch = assignment.tableIds.some(assignedTableId => 
                String(assignedTableId) === String(tableId)
              );
              if (foundMatch) {
                console.log(\`[KITCHEN-LOOKUP] MATCHED tableId "\${tableId}" in \${assignment.kitchenId}\`);
                return assignment.kitchenId;
              }
            }
            
            // Also check by finding the table and matching by number
            if (tableNumber) {
              for (const assignedTableId of assignment.tableIds) {
                const table = await Table.findOne({ 
                  $or: [
                    { id: assignedTableId },
                    { _id: assignedTableId },
                    { number: tableNumber },
                    { number: String(tableNumber) }
                  ]
                });
                if (table) {
                  console.log(\`  Found table in DB: number=\${table.number}, id=\${table.id}, _id=\${table._id}\`);
                  if (table.number === tableNumber || String(table.number) === String(tableNumber)) {
                    console.log(\`[KITCHEN-LOOKUP] MATCHED table number \${tableNumber} (db id: \${assignedTableId}) in \${assignment.kitchenId}\`);
                    return assignment.kitchenId;
                  }
                }
              }
            }
          }
        }
        console.log(\`[KITCHEN-LOOKUP] Table \${tableId || tableNumber} NOT FOUND in any assignment for this waiter\`);
      }
      
      // Fallback: return first assignment's kitchen
      const fallbackKitchen = assignments[0].kitchenId;
      console.log(\`[KITCHEN-LOOKUP] Using FALLBACK - first assignment kitchen: \${fallbackKitchen}\`);
      return fallbackKitchen;
    } catch (err) {
      console.error('[KITCHEN-LOOKUP] Error fetching waiter assignment:', err);
      return null;
    }
  }`;
  
  content = content.replace(oldKitchenAssignment, newKitchenAssignment);
  console.log('✅ Fixed getWaiterKitchenAssignment function');
} else {
  console.log('⚠️  Could not find getWaiterKitchenAssignment function');
}

// Add emergency override endpoint before the server.listen line
const beforeServerListen = content.lastIndexOf('// Start server');
if (beforeServerListen > 0) {
  const emergencyEndpoint = `
  // EMERGENCY OVERRIDE: Force kitchen assignment
  if (pathname === '/api/admin/force-order-kitchen' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const { orderId, kitchenId } = JSON.parse(body);
        console.log('[ADMIN] Force kitchen assignment:', orderId, '->', kitchenId);
        
        let order = await Order.findOne({ id: orderId });
        if (!order && orderId.length === 24) {
          order = await Order.findById(orderId).catch(() => null);
        }
        
        if (!order) {
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'Order not found' }));
          return;
        }
        
        order.assignedKitchen = kitchenId;
        await order.save();
        
        console.log(\`[ADMIN] Order \${orderId} reassigned to \${kitchenId}\`);
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: order }));
      } catch (err) {
        console.error('[ADMIN] Error forcing kitchen assignment:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

`;
  
  content = content.substring(0, beforeServerListen) + emergencyEndpoint + content.substring(beforeServerListen);
  console.log('✅ Added emergency override endpoint POST /api/admin/force-order-kitchen');
} else {
  console.log('⚠️  Could not find server.listen section');
}

// Write back to file
fs.writeFileSync(serverPath, content, 'utf8');
console.log('✅ All fixes applied to server.js');
