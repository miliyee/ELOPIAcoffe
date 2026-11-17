const { MongoClient } = require('mongodb');

const uri = "mongodb+srv://ELOPIA:zeryehun102030@cluster0.ty0i0cb.mongodb.net/elopia-coffee";
const client = new MongoClient(uri);

async function checkKitchenUsers() {
  try {
    await client.connect();
    console.log('Connected to MongoDB\n');
    
    const db = client.db('elopia-coffee');
    
    // Get all kitchen role users
    const kitchenUsers = await db.collection('users').find({ role: 'kitchen' }).toArray();
    
    console.log('═══════════════════════════════════');
    console.log('KITCHEN ROLE USERS');
    console.log('═══════════════════════════════════');
    console.log(`Found ${kitchenUsers.length} kitchen users:\n`);
    
    kitchenUsers.forEach(user => {
      console.log(`Username: ${user.username}`);
      console.log(`  - ID: ${user._id}`);
      console.log(`  - Role: ${user.role}`);
      console.log(`  - Assigned Kitchen: ${user.assignedKitchen || 'NOT SET'}`);
      console.log(`  - Status: ${user.status}`);
      console.log(`  - Created: ${user.createdAt}`);
      console.log('');
    });
    
    // Count by kitchen
    const kitchen1Count = kitchenUsers.filter(u => u.assignedKitchen === 'kitchen1').length;
    const kitchen2Count = kitchenUsers.filter(u => u.assignedKitchen === 'kitchen2').length;
    const unassignedCount = kitchenUsers.filter(u => !u.assignedKitchen).length;
    
    console.log('═══════════════════════════════════');
    console.log('SUMMARY');
    console.log('═══════════════════════════════════');
    console.log(`Total kitchen users: ${kitchenUsers.length}`);
    console.log(`Assigned to 1st Kitchen: ${kitchen1Count}`);
    console.log(`Assigned to 2nd Kitchen: ${kitchen2Count}`);
    console.log(`Not assigned: ${unassignedCount}`);
    
    if (kitchen2Count === 0) {
      console.log('\n🔴 PROBLEM: No users assigned to 2nd Kitchen!');
      console.log('All kitchen accounts are defaulting to 1st Kitchen.');
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

checkKitchenUsers();
