const { MongoClient } = require('mongodb');

const uri = "mongodb+srv://ELOPIA:zeryehun102030@cluster0.ty0i0cb.mongodb.net/elopia-coffee";
const client = new MongoClient(uri);

async function checkAssignments() {
  try {
    await client.connect();
    console.log('Connected to MongoDB');
    
    const db = client.db('elopia-coffee');
    
    // Find the problematic waiter
    const waiterUsers = await db.collection('users').find({ 
      role: 'waiter' 
    }).toArray();
    
    console.log('\n📋 ALL WAITER USERS:');
    waiterUsers.forEach(user => {
      console.log(`  - ${user.username} (${user._id})`);
    });
    
    // Get ALL assignments
    const assignments = await db.collection('waiterAssignments').find({}).toArray();
    
    console.log(`\n📊 TOTAL ASSIGNMENTS IN DB: ${assignments.length}`);
    
    assignments.forEach(assignment => {
      console.log(`\n🔍 Assignment ID: ${assignment._id}`);
      console.log(`   Waiter ID: ${assignment.waiterId}`);
      console.log(`   Kitchen ID: ${assignment.kitchenId}`);
      console.log(`   Kitchen Name: ${assignment.kitchenName}`);
      console.log(`   Table IDs: ${JSON.stringify(assignment.tableIds)}`);
      console.log(`   Created At: ${assignment.createdAt}`);
    });
    
    // Check for the specific waiter ID from logs
    const targetWaiterId = '6afb681afd0edfe767d7738c';
    const targetAssignments = assignments.filter(a => a.waiterId === targetWaiterId);
    
    console.log(`\n🎯 ASSIGNMENTS FOR WAITER ${targetWaiterId}:`);
    if (targetAssignments.length === 0) {
      console.log('   ❌ NO ASSIGNMENTS FOUND - This is the problem!');
    } else {
      console.log(`   ✅ Found ${targetAssignments.length} assignment(s)`);
      targetAssignments.forEach(a => {
        console.log(`      Kitchen: ${a.kitchenName}, Tables: ${a.tableIds.length}`);
      });
    }
    
    // Check all tables
    const tables = await db.collection('tables').find({}).toArray();
    console.log(`\n🪑 TOTAL TABLES: ${tables.length}`);
    tables.forEach(table => {
      console.log(`   Table: ${table.tableNumber} - Waiter: ${table.assignedWaiterId || 'UNASSIGNED'}`);
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

checkAssignments();
