const mongoose = require('mongoose');
require('dotenv').config();

const DB_PASSWORD = process.env.DB_PASSWORD || '';
const MONGODB_URI = process.env.MONGODB_URI 
  ? process.env.MONGODB_URI.replace('<db_password>', DB_PASSWORD)
  : 'mongodb://localhost:27017/elopia-coffee';

async function queryData() {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log('Connected to MongoDB');
    
    const Order = mongoose.model('Order', new mongoose.Schema({}, { strict: false }), 'orders');
    const WaiterAssignment = mongoose.model('WaiterAssignment', new mongoose.Schema({}, { strict: false }), 'waiterassignments');
    const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }), 'users');
    
    // Query orders by assignedKitchen
    const kitchen1Orders = await Order.countDocuments({ assignedKitchen: 'kitchen1' });
    const kitchen2Orders = await Order.countDocuments({ assignedKitchen: 'kitchen2' });
    const noKitchenOrders = await Order.countDocuments({ assignedKitchen: { $exists: false } });
    const totalOrders = await Order.countDocuments({});
    
    console.log('\n=== ORDER DISTRIBUTION ===');
    console.log('Total orders:', totalOrders);
    console.log('Kitchen1 orders:', kitchen1Orders);
    console.log('Kitchen2 orders:', kitchen2Orders);
    console.log('No assignedKitchen:', noKitchenOrders);
    
    // Sample some orders to see createdBy values
    const sampleOrders = await Order.find({}).limit(5).select('orderNumber createdBy assignedKitchen tableNumber tableId');
    console.log('\n=== SAMPLE ORDERS ===');
    sampleOrders.forEach(o => {
      console.log(`Order ${o.orderNumber}: createdBy="${o.createdBy}", kitchen=${o.assignedKitchen}, table=${o.tableNumber}, tableId=${o.tableId}`);
    });
    
    // Query waiter assignments
    const assignments = await WaiterAssignment.find({ status: 'active' });
    console.log('\n=== WAITER ASSIGNMENTS ===');
    console.log('Total active assignments:', assignments.length);
    assignments.forEach(a => {
      console.log(`Waiter ${a.waiterName} (ID: ${a.waiterId}): Kitchen=${a.kitchenId}, Tables=[${a.tableIds?.join(', ') || 'none'}]`);
    });
    
    // Query users to see their _id vs id
    const waiters = await User.find({ role: 'waiter' });
    console.log('\n=== WAITER USERS ===');
    waiters.forEach(w => {
      console.log(`User ${w.firstName} ${w.lastName}: _id=${w._id}, username=${w.username}`);
    });
    
    await mongoose.connection.close();
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

queryData();
