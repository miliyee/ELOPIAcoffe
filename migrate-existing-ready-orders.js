// One-time migration: Create notifications for existing ready orders
// Run this on the backend to populate notifications for orders that were marked ready before the notification system existed

require('dotenv').config();
const mongoose = require('mongoose');

const DB_PASSWORD = process.env.DB_PASSWORD || '';
const MONGODB_URI = process.env.MONGODB_URI 
  ? process.env.MONGODB_URI.replace('<db_password>', DB_PASSWORD)
  : 'mongodb+srv://ELOPIA:zeryehun102030@cluster0.ty0i0cb.mongodb.net/elopia-coffee?retryWrites=true&w=majority&appName=Cluster0';

// Order Schema
const orderSchema = new mongoose.Schema({
  orderNumber: String,
  tableNumber: Number,
  items: Array,
  status: String,
  createdBy: String,
  createdAt: Date
}, { strict: false });

const Order = mongoose.model('Order', orderSchema);

// WaiterNotification Schema
const waiterNotificationSchema = new mongoose.Schema({
  orderId: { type: String, required: true },
  orderNumber: { type: String, required: true },
  tableNumber: { type: Number, required: true },
  tableId: { type: String, required: true },
  items: { type: String, required: true },
  itemCount: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'acknowledged'], default: 'pending' },
  waiterId: { type: String, required: true },
  type: { type: String, default: 'order-ready' },
  createdAt: { type: Date, default: Date.now },
  acknowledgedAt: { type: Date }
});

const WaiterNotification = mongoose.model('WaiterNotification', waiterNotificationSchema);

// Waiter assignments from localStorage format
// You need to manually set this based on your actual assignments
const WAITER_ASSIGNMENTS = {
  '6ada35e6a7ab8c0eccf0bac4': [
    'table-1794491556018',
    'table-1794491571733',
    'table-1792704592391',
    'table-1794491531022',
    'table-1790132418337',
    'table-1794580625258',
    'table-1794580647509',
    'table-1794580674606'
  ],
  '6ada1398dc3267ef21f99870': [
    // Add other waiter's table IDs here
  ]
};

// Table number to table ID mapping (you need to populate this based on your tables)
const TABLE_NUMBER_TO_ID = {
  1: 'table-1794491556018',
  2: 'table-1794491571733',
  3: 'table-1792704592391',
  4: 'table-1794491531022',
  5: 'table-1790132418337',
  6: 'table-1794580625258',
  7: 'table-1794580647509',
  8: 'table-1794580674606',
  // Add more mappings as needed
};

async function migrateReadyOrders() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find all orders with status 'ready'
    const readyOrders = await Order.find({ status: 'ready' });
    console.log(`📋 Found ${readyOrders.length} ready orders`);

    let created = 0;
    let skipped = 0;

    for (const order of readyOrders) {
      try {
        // Check if notification already exists
        const existingNotification = await WaiterNotification.findOne({ orderId: order._id.toString() });
        
        if (existingNotification) {
          console.log(`⏭️  Skipping order ${order.orderNumber} - notification already exists`);
          skipped++;
          continue;
        }

        // Find table ID from table number
        const tableId = TABLE_NUMBER_TO_ID[order.tableNumber] || `table-${order.tableNumber}`;

        // Find assigned waiter
        let assignedWaiterId = null;
        for (const [waiterId, tableIds] of Object.entries(WAITER_ASSIGNMENTS)) {
          if (tableIds.includes(tableId)) {
            assignedWaiterId = waiterId;
            break;
          }
        }

        if (!assignedWaiterId) {
          console.warn(`⚠️  No waiter assigned to table ${order.tableNumber} - skipping order ${order.orderNumber}`);
          skipped++;
          continue;
        }

        // Create notification
        const notification = new WaiterNotification({
          orderId: order._id.toString(),
          orderNumber: order.orderNumber,
          tableNumber: order.tableNumber,
          tableId: tableId,
          items: order.items.map(i => i.name).join(', '),
          itemCount: order.items.length,
          status: 'pending',
          waiterId: assignedWaiterId,
          type: 'order-ready',
          createdAt: new Date()
        });

        await notification.save();
        console.log(`✅ Created notification for order ${order.orderNumber} (Table ${order.tableNumber}) → Waiter ${assignedWaiterId}`);
        created++;

      } catch (error) {
        console.error(`❌ Error processing order ${order.orderNumber}:`, error.message);
      }
    }

    console.log('\n📊 Migration Summary:');
    console.log(`   Total ready orders: ${readyOrders.length}`);
    console.log(`   ✅ Notifications created: ${created}`);
    console.log(`   ⏭️  Skipped: ${skipped}`);

    await mongoose.connection.close();
    console.log('👋 MongoDB connection closed');
    process.exit(0);

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

migrateReadyOrders();
