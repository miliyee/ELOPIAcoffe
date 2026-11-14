// ELOPIA Coffee - MongoDB Backend Server
require('dotenv').config();
const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const MONGODB_URI = process.env.MONGODB_URI 
  ? process.env.MONGODB_URI.replace('<db_password>', DB_PASSWORD)
  : 'mongodb://localhost:27017/elopia-coffee';

console.log('🚀 Starting ELOPIA Coffee Server...');
console.log('📦 Environment:', NODE_ENV);
console.log('🔌 Port:', PORT);
console.log('🔍 Debug - Environment Variables:');
console.log('   MONGODB_URI exists:', !!process.env.MONGODB_URI);
console.log('   DB_PASSWORD exists:', !!process.env.DB_PASSWORD);
console.log('   Connecting to:', MONGODB_URI.includes('mongodb.net') ? 'MongoDB Atlas' : 'Local MongoDB');
if (!process.env.MONGODB_URI) {
  console.warn('⚠️  WARNING: MONGODB_URI not set! Using localhost fallback.');
  console.warn('⚠️  Set MONGODB_URI in Render Environment Variables!');
}
if (!process.env.DB_PASSWORD) {
  console.warn('⚠️  WARNING: DB_PASSWORD not set!');
}

// ===== MONGODB CONNECTION =====
const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log('✅ MongoDB connected successfully');
    console.log('📍 Database:', MONGODB_URI.includes('mongodb.net') ? 'MongoDB Atlas' : 'Local MongoDB');
    
    // Initialize default data after connection
    await initializeDefaultData();
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    console.error('💡 Check your MONGODB_URI and DB_PASSWORD environment variables');
    console.warn('⚠️  WARNING: Continuing WITHOUT database - data will be in-memory only!');
    console.warn('⚠️  To enable multi-device access, provide a valid MongoDB Atlas URL');
    // DON'T EXIT - continue without DB for now
    await initializeDefaultData();
  }
};

// Handle MongoDB connection events
mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️  MongoDB disconnected');
});

process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('👋 MongoDB connection closed through app termination');
  process.exit(0);
});

// ===== MONGOOSE SCHEMAS =====

// User Schema
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  role: { type: String, enum: ['admin', 'waiter', 'kitchen', 'finance', 'cashier'], default: 'waiter' },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// Menu Item Schema
const menuItemSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true }, // Custom ID field for frontend compatibility
  categoryId: { type: String, required: true },
  name: { type: String, required: true },
  description: String,
  price: { type: Number, required: true },
  image: String,
  rating: Number,
  preparationTime: Number,
  isAvailable: { type: Boolean, default: true },
  isVegetarian: { type: Boolean, default: false },
  isSpicy: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const MenuItem = mongoose.model('MenuItem', menuItemSchema);

// Table Schema
const tableSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true }, // Custom ID field for frontend compatibility
  number: { type: String, required: true },
  status: { type: String, enum: ['available', 'occupied', 'call-pending', 'call-accepted'], default: 'available' },
  callTime: String,
  acceptedTime: String,
  assignedWaiterId: String,
  createdAt: { type: Date, default: Date.now }
});

const Table = mongoose.model('Table', tableSchema);

// Waiter Call Schema
const waiterCallSchema = new mongoose.Schema({
  tableId: { type: String, required: true },
  tableNumber: { type: String, required: true },
  status: { type: String, enum: ['pending', 'accepted', 'completed'], default: 'pending' },
  timestamp: String,
  assignedWaiterId: String,
  acceptedAt: String,
  createdAt: { type: Date, default: Date.now }
});

const WaiterCall = mongoose.model('WaiterCall', waiterCallSchema);

// Order Schema
const orderSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  orderNumber: String,
  tableId: String,
  tableNumber: String,
  items: [{ 
    id: String,
    name: String, 
    price: Number, 
    quantity: Number 
  }],
  totalAmount: Number,
  status: { type: String, enum: ['pending', 'preparing', 'ready', 'completed', 'paid'], default: 'pending' },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  createdBy: String,
  notes: String,
  createdAt: { type: Date, default: Date.now }
});

const Order = mongoose.model('Order', orderSchema);

// Finance Transaction Schema
const financeTransactionSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  date: { type: Date, default: Date.now },
  type: { type: String, enum: ['income', 'expense'], required: true },
  category: String,
  description: String,
  amount: { type: Number, required: true },
  status: { type: String, enum: ['completed', 'pending', 'failed'], default: 'completed' },
  orderId: String,
  bankName: String,
  transactionRef: String,
  vatRate: Number,
  vatAmount: Number,
  amountBeforeVat: Number,
  createdAt: { type: Date, default: Date.now }
});

const FinanceTransaction = mongoose.model('FinanceTransaction', financeTransactionSchema);

// Attendance Schema
const attendanceSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  employeeId: String,
  employeeName: String,
  date: { type: Date, default: Date.now },
  checkIn: String,
  checkOut: String,
  status: { type: String, enum: ['present', 'absent', 'late', 'half-day'], default: 'present' },
  notes: String,
  createdAt: { type: Date, default: Date.now }
});

const Attendance = mongoose.model('Attendance', attendanceSchema);

// Robot Schema
const robotSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  name: String,
  status: { type: String, enum: ['idle', 'busy', 'charging', 'error'], default: 'idle' },
  battery: { type: Number, default: 100 },
  currentTask: String,
  location: String,
  createdAt: { type: Date, default: Date.now }
});

const Robot = mongoose.model('Robot', robotSchema);

// Waiter Notification Schema
const waiterNotificationSchema = new mongoose.Schema({
  orderId: { type: String, required: true },
  orderNumber: { type: String, required: true },
  tableNumber: { type: String, required: true },
  tableId: { type: String, required: true },
  items: { type: String, required: true },
  itemCount: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'acknowledged'], default: 'pending' },
  waiterId: { type: String, required: true },
  type: { type: String, default: 'order-ready' },
  createdAt: { type: Date, default: Date.now },
  acknowledgedAt: { type: Date }
});

// Create indexes for better query performance
waiterNotificationSchema.index({ waiterId: 1, status: 1 });
waiterNotificationSchema.index({ createdAt: -1 });

const WaiterNotification = mongoose.model('WaiterNotification', waiterNotificationSchema);

// ===== INITIALIZE DEFAULT DATA =====
const initializeDefaultData = async () => {
  try {
    // Check if admin exists
    const adminExists = await User.findOne({ username: 'admin' });
    
    if (!adminExists) {
      console.log('🔧 Initializing default users...');
      
      const defaultUsers = [
        {
          username: 'admin',
          password: 'admin',
          firstName: 'Admin',
          lastName: 'User',
          role: 'admin'
        },
        {
          username: 'waiter1',
          password: 'waiter1',
          firstName: 'John',
          lastName: 'Smith',
          role: 'waiter'
        },
        {
          username: 'waiter2',
          password: 'waiter2',
          firstName: 'Sarah',
          lastName: 'Johnson',
          role: 'waiter'
        }
      ];

      await User.insertMany(defaultUsers);
      console.log('✅ Default users created');
    }
    
    // Migrate existing ready orders to notifications (one-time migration)
    await migrateExistingReadyOrders();
    
  } catch (err) {
    console.error('❌ Error initializing data:', err);
  }
};

// ===== MIGRATE EXISTING READY ORDERS TO NOTIFICATIONS =====
const migrateExistingReadyOrders = async () => {
  try {
    // Find all orders with status 'ready' that don't have notifications
    const readyOrders = await Order.find({ status: 'ready' });
    
    if (readyOrders.length === 0) {
      return; // No ready orders to migrate
    }
    
    console.log(`🔄 Checking ${readyOrders.length} ready orders for missing notifications...`);
    
    let created = 0;
    
    for (const order of readyOrders) {
      try {
        // Check if notification already exists
        const existingNotification = await WaiterNotification.findOne({ 
          orderId: order._id.toString() 
        });
        
        if (existingNotification) {
          continue; // Skip if notification already exists
        }
        
        // For migration, we'll create notification without waiter assignment check
        // Frontend will filter by waiterId when fetching
        // Create a generic notification that any waiter can see based on table assignment
        const notification = new WaiterNotification({
          orderId: order._id.toString(),
          orderNumber: order.orderNumber,
          tableNumber: order.tableNumber,
          tableId: `table-${order.tableNumber}`, // Generic table ID
          items: order.items.map(i => i.name).join(', '),
          itemCount: order.items.length,
          status: 'pending',
          waiterId: 'migration', // Special marker for migrated orders
          type: 'order-ready',
          createdAt: order.createdAt || new Date()
        });
        
        await notification.save();
        created++;
        
      } catch (error) {
        // Silent fail on individual order errors
        console.error(`Failed to migrate order ${order.orderNumber}:`, error.message);
      }
    }
    
    if (created > 0) {
      console.log(`✅ Migrated ${created} ready orders to notifications`);
    }
    
  } catch (error) {
    console.error('❌ Migration error:', error.message);
  }
};

// Initialize on startup
initializeDefaultData();

// ===== STATIC FILE SERVING =====
const DIST_DIR = path.join(__dirname, 'packages', 'frontend', 'dist');
const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject'
};

const serveStaticFile = (filePath, res) => {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') {
        // File not found, serve index.html for SPA routing
        fs.readFile(path.join(DIST_DIR, 'index.html'), (err, data) => {
          if (err) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('404 Not Found');
          } else {
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(data);
          }
        });
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('500 Internal Server Error');
      }
    } else {
      const ext = path.extname(filePath);
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    }
  });
};

// ===== HTTP SERVER =====
const server = http.createServer(async (req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  console.log(`[${new Date().toISOString()}] ${req.method} ${pathname}`);

  // ===== HEALTH CHECK =====
  if (pathname === '/health' && req.method === 'GET') {
    res.writeHead(200);
    res.end(JSON.stringify({
      status: 'healthy',
      service: 'ELOPIA Coffee API',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    }));
    return;
  }

  // ===== AUTH ENDPOINTS =====
  
  // Login
  if (pathname === '/api/auth/login' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const { username, password } = JSON.parse(body);
        const user = await User.findOne({ username, password });

        if (user) {
          // Check if user is suspended
          if (user.status === 'suspended') {
            res.writeHead(403);
            res.end(JSON.stringify({ success: false, error: 'Account is suspended. Please contact administrator.' }));
            return;
          }

          const token = `token-${user._id}`;
          res.writeHead(200);
          res.end(JSON.stringify({
            success: true,
            data: {
              accessToken: token,
              refreshToken: token, // Using same token for simplicity
              user: {
                id: user._id.toString(),
                username: user.username,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role
              }
            }
          }));
        } else {
          res.writeHead(401);
          res.end(JSON.stringify({ success: false, error: 'Invalid credentials' }));
        }
      } catch (err) {
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // ===== USER ENDPOINTS =====
  
  // Get all users
  if (pathname === '/api/users' && req.method === 'GET') {
    try {
      const users = await User.find({}, '-password');
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: users }));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Create user
  if (pathname === '/api/users' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const userData = JSON.parse(body);
        const user = new User(userData);
        await user.save();
        
        const userResponse = user.toObject();
        delete userResponse.password;
        
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: userResponse }));
      } catch (err) {
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Update user
  if (pathname.startsWith('/api/users/') && req.method === 'PUT') {
    const userId = pathname.split('/')[3];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const updates = JSON.parse(body);
        
        // 🔒 SAFETY: Never accidentally clear the password
        // If password is undefined, null, or empty string, don't update it
        if (!updates.password || updates.password.trim() === '') {
          delete updates.password;
        }
        
        const user = await User.findByIdAndUpdate(userId, updates, { new: true }).select('-password');
        
        if (user) {
          res.writeHead(200);
          res.end(JSON.stringify({ success: true, data: user }));
        } else {
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'User not found' }));
        }
      } catch (err) {
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Delete user
  if (pathname.startsWith('/api/users/') && req.method === 'DELETE') {
    const userId = pathname.split('/')[3];
    try {
      const user = await User.findByIdAndDelete(userId);
      
      if (user) {
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, message: 'User deleted' }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'User not found' }));
      }
    } catch (err) {
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // ===== MENU ENDPOINTS =====
  
  // Get all menu items
  if (pathname === '/api/menu-items' && req.method === 'GET') {
    try {
      const items = await MenuItem.find({});
      console.log(`✅ [MENU] Fetched ${items.length} items from MongoDB`);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: items }));
    } catch (err) {
      console.error('❌ [MENU] Error fetching items:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Create menu item
  if (pathname === '/api/menu-items' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const itemData = JSON.parse(body);
        console.log('🔥 [MENU] Creating new item:', itemData);
        
        const item = new MenuItem(itemData);
        await item.save();
        
        console.log('✅ [MENU] Item created in MongoDB:', item._id);
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: item }));
      } catch (err) {
        console.error('❌ [MENU] Error creating item:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Update menu item
  if (pathname.startsWith('/api/menu-items/') && req.method === 'PUT') {
    const itemId = pathname.split('/')[3];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const updates = JSON.parse(body);
        console.log('🔥 [MENU] Updating item:', itemId, updates);
        
        // Try to find by id field first (custom ID), then by MongoDB _id
        let item = await MenuItem.findOne({ id: itemId });
        
        if (!item) {
          item = await MenuItem.findById(itemId).catch(() => null);
        }
        
        if (!item) {
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'Item not found' }));
          return;
        }
        
        Object.assign(item, updates);
        await item.save();
        
        console.log('✅ [MENU] Item updated in MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: item }));
      } catch (err) {
        console.error('❌ [MENU] Error updating item:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Delete menu item
  if (pathname.startsWith('/api/menu-items/') && req.method === 'DELETE') {
    const itemId = pathname.split('/')[3];
    try {
      console.log('🔥 [MENU] Deleting item:', itemId);
      
      // Try to find by id field first (custom ID), then by MongoDB _id
      let item = await MenuItem.findOne({ id: itemId });
      
      if (!item) {
        item = await MenuItem.findById(itemId).catch(() => null);
      }
      
      if (item) {
        await MenuItem.deleteOne({ _id: item._id });
        console.log('✅ [MENU] Item deleted from MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, message: 'Item deleted' }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Item not found' }));
      }
    } catch (err) {
      console.error('❌ [MENU] Error deleting item:', err);
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Legacy endpoint compatibility - redirect /api/menu to /api/menu-items
  if (pathname === '/api/menu' && req.method === 'GET') {
    try {
      const items = await MenuItem.find({});
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: items }));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // ===== TABLE ENDPOINTS =====
  
  // Get all tables
  if (pathname === '/api/tables' && req.method === 'GET') {
    try {
      // Check MongoDB connection
      if (mongoose.connection.readyState !== 1) {
        console.error('❌ MongoDB not connected. State:', mongoose.connection.readyState);
        res.writeHead(503);
        res.end(JSON.stringify({ success: false, error: 'Database not connected' }));
        return;
      }
      
      const tables = await Table.find({});
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: tables }));
    } catch (err) {
      console.error('❌ Error fetching tables:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Create table
  if (pathname === '/api/tables' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const tableData = JSON.parse(body);
        
        // Check if table number already exists
        const existingTable = await Table.findOne({ number: tableData.number });
        if (existingTable) {
          res.writeHead(400);
          res.end(JSON.stringify({ success: false, error: `Table ${tableData.number} already exists` }));
          return;
        }
        
        const table = new Table(tableData);
        await table.save();
        
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: table }));
      } catch (err) {
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Get single table
  if (pathname.startsWith('/api/tables/') && req.method === 'GET') {
    const tableId = pathname.split('/')[3];
    try {
      // Try to find by MongoDB _id first, then by custom id field
      let table = await Table.findById(tableId).catch(() => null);
      
      // If not found by _id, try finding by custom id field
      if (!table) {
        table = await Table.findOne({ id: tableId });
      }
      
      // If table doesn't exist, create it automatically (for QR code scans)
      if (!table) {
        console.log(`📝 Creating new table: ${tableId}`);
        
        // Generate next table number based on existing tables
        const existingTables = await Table.find({});
        const highestNumber = existingTables.reduce((max, t) => {
          const num = parseInt(t.number);
          return !isNaN(num) && num > max ? num : max;
        }, 0);
        const nextNumber = (highestNumber + 1).toString();
        
        table = new Table({
          id: tableId,
          number: nextNumber,
          status: 'available'
        });
        await table.save();
        console.log(`✅ Table created: ${tableId} (Table #${nextNumber})`);
      }
      
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: table }));
    } catch (err) {
      res.writeHead(400);
      res.end(JSON.stringify({ success: true, error: err.message }));
    }
    return;
  }

  // Update table
  if (pathname.startsWith('/api/tables/') && req.method === 'PUT') {
    const tableId = pathname.split('/')[3];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const updates = JSON.parse(body);
        
        // Try to find by MongoDB _id first, then by custom id field
        let table = await Table.findById(tableId).catch(() => null);
        
        // If not found by _id, try finding by custom id field
        if (!table) {
          table = await Table.findOne({ id: tableId });
        }
        
        if (!table) {
          // Create new table if it doesn't exist
          table = new Table({ id: tableId, ...updates });
          await table.save();
        } else {
          Object.assign(table, updates);
          await table.save();
        }
        
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: table }));
      } catch (err) {
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Delete table
  if (pathname.startsWith('/api/tables/') && req.method === 'DELETE') {
    const tableId = pathname.split('/')[3];
    try {
      // Try to find by MongoDB _id first, then by custom id field
      let table = await Table.findById(tableId).catch(() => null);
      
      // If not found by _id, try finding by custom id field
      if (!table) {
        table = await Table.findOne({ id: tableId });
      }
      
      if (table) {
        // Delete the table
        await Table.deleteOne({ _id: table._id });
        
        // Also delete all waiter calls associated with this table
        const deletedCalls = await WaiterCall.deleteMany({ tableId: tableId });
        console.log(`[DELETE TABLE] Deleted ${deletedCalls.deletedCount} waiter calls for table ${tableId}`);
        
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, message: 'Table deleted', callsDeleted: deletedCalls.deletedCount }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Table not found' }));
      }
    } catch (err) {
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // ===== WAITER CALL ENDPOINTS =====
  
  // Get all waiter calls
  if (pathname === '/api/waiter-calls' && req.method === 'GET') {
    try {
      const calls = await WaiterCall.find({});
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: calls }));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Create waiter call
  if (pathname === '/api/waiter-calls' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const callData = JSON.parse(body);
        const call = new WaiterCall(callData);
        await call.save();
        
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: call }));
      } catch (err) {
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Update waiter call
  if (pathname.startsWith('/api/waiter-calls/') && req.method === 'PUT') {
    const callId = pathname.split('/')[3];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const updates = JSON.parse(body);
        const call = await WaiterCall.findByIdAndUpdate(callId, updates, { new: true });
        
        if (call) {
          res.writeHead(200);
          res.end(JSON.stringify({ success: true, data: call }));
        } else {
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'Call not found' }));
        }
      } catch (err) {
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Delete waiter call
  if (pathname.startsWith('/api/waiter-calls/') && req.method === 'DELETE') {
    const callId = pathname.split('/')[3];
    try {
      const call = await WaiterCall.findByIdAndDelete(callId);
      
      if (call) {
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, message: 'Call deleted' }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Call not found' }));
      }
    } catch (err) {
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // ===== ORDER ENDPOINTS =====
  
  // Get all orders
  if (pathname === '/api/orders' && req.method === 'GET') {
    try {
      const orders = await Order.find({}).sort({ createdAt: -1 });
      console.log(`✅ [ORDERS] Fetched ${orders.length} orders from MongoDB`);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: orders }));
    } catch (err) {
      console.error('❌ [ORDERS] Error fetching orders:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Create order
  if (pathname === '/api/orders' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const orderData = JSON.parse(body);
        console.log('🔥 [ORDERS] Creating new order:', orderData);
        
        const order = new Order(orderData);
        await order.save();
        
        console.log('✅ [ORDERS] Order created in MongoDB:', order._id);
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: order }));
      } catch (err) {
        console.error('❌ [ORDERS] Error creating order:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Update order
  if (pathname.startsWith('/api/orders/') && req.method === 'PUT') {
    const orderId = pathname.split('/')[3];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const updates = JSON.parse(body);
        console.log('🔥 [ORDERS] Updating order:', orderId, updates);
        
        let order = await Order.findOne({ id: orderId });
        if (!order) {
          order = await Order.findById(orderId).catch(() => null);
        }
        
        if (!order) {
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'Order not found' }));
          return;
        }
        
        Object.assign(order, updates);
        await order.save();
        
        console.log('✅ [ORDERS] Order updated in MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: order }));
      } catch (err) {
        console.error('❌ [ORDERS] Error updating order:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Delete order
  if (pathname.startsWith('/api/orders/') && req.method === 'DELETE') {
    const orderId = pathname.split('/')[3];
    try {
      console.log('🔥 [ORDERS] Deleting order:', orderId);
      
      let order = await Order.findOne({ id: orderId });
      if (!order) {
        order = await Order.findById(orderId).catch(() => null);
      }
      
      if (order) {
        await Order.deleteOne({ _id: order._id });
        console.log('✅ [ORDERS] Order deleted from MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, message: 'Order deleted' }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Order not found' }));
      }
    } catch (err) {
      console.error('❌ [ORDERS] Error deleting order:', err);
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // ===== FINANCE ENDPOINTS =====
  
  // Get all transactions
  if (pathname === '/api/finance/transactions' && req.method === 'GET') {
    try {
      const transactions = await FinanceTransaction.find({}).sort({ date: -1 });
      console.log(`✅ [FINANCE] Fetched ${transactions.length} transactions from MongoDB`);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: transactions }));
    } catch (err) {
      console.error('❌ [FINANCE] Error fetching transactions:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Create transaction
  if (pathname === '/api/finance/transactions' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const transactionData = JSON.parse(body);
        console.log('🔥 [FINANCE] Creating new transaction:', transactionData);
        
        const transaction = new FinanceTransaction(transactionData);
        await transaction.save();
        
        console.log('✅ [FINANCE] Transaction created in MongoDB:', transaction._id);
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: transaction }));
      } catch (err) {
        console.error('❌ [FINANCE] Error creating transaction:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Update transaction
  if (pathname.startsWith('/api/finance/transactions/') && req.method === 'PUT') {
    const transactionId = pathname.split('/')[4];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const updates = JSON.parse(body);
        console.log('🔥 [FINANCE] Updating transaction:', transactionId, updates);
        
        let transaction = await FinanceTransaction.findOne({ id: transactionId });
        if (!transaction) {
          transaction = await FinanceTransaction.findById(transactionId).catch(() => null);
        }
        
        if (!transaction) {
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'Transaction not found' }));
          return;
        }
        
        Object.assign(transaction, updates);
        await transaction.save();
        
        console.log('✅ [FINANCE] Transaction updated in MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: transaction }));
      } catch (err) {
        console.error('❌ [FINANCE] Error updating transaction:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Delete transaction
  if (pathname.startsWith('/api/finance/transactions/') && req.method === 'DELETE') {
    const transactionId = pathname.split('/')[4];
    try {
      console.log('🔥 [FINANCE] Deleting transaction:', transactionId);
      
      let transaction = await FinanceTransaction.findOne({ id: transactionId });
      if (!transaction) {
        transaction = await FinanceTransaction.findById(transactionId).catch(() => null);
      }
      
      if (transaction) {
        await FinanceTransaction.deleteOne({ _id: transaction._id });
        console.log('✅ [FINANCE] Transaction deleted from MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, message: 'Transaction deleted' }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Transaction not found' }));
      }
    } catch (err) {
      console.error('❌ [FINANCE] Error deleting transaction:', err);
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // ===== ATTENDANCE ENDPOINTS =====
  
  // Get all attendance records
  if (pathname === '/api/attendance' && req.method === 'GET') {
    try {
      const records = await Attendance.find({}).sort({ date: -1 });
      console.log(`✅ [ATTENDANCE] Fetched ${records.length} records from MongoDB`);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: records }));
    } catch (err) {
      console.error('❌ [ATTENDANCE] Error fetching records:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Create attendance record
  if (pathname === '/api/attendance' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const attendanceData = JSON.parse(body);
        console.log('🔥 [ATTENDANCE] Creating new record:', attendanceData);
        
        const record = new Attendance(attendanceData);
        await record.save();
        
        console.log('✅ [ATTENDANCE] Record created in MongoDB:', record._id);
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: record }));
      } catch (err) {
        console.error('❌ [ATTENDANCE] Error creating record:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Update attendance record
  if (pathname.startsWith('/api/attendance/') && req.method === 'PUT') {
    const recordId = pathname.split('/')[3];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const updates = JSON.parse(body);
        console.log('🔥 [ATTENDANCE] Updating record:', recordId, updates);
        
        let record = await Attendance.findOne({ id: recordId });
        if (!record) {
          record = await Attendance.findById(recordId).catch(() => null);
        }
        
        if (!record) {
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'Record not found' }));
          return;
        }
        
        Object.assign(record, updates);
        await record.save();
        
        console.log('✅ [ATTENDANCE] Record updated in MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: record }));
      } catch (err) {
        console.error('❌ [ATTENDANCE] Error updating record:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Delete attendance record
  if (pathname.startsWith('/api/attendance/') && req.method === 'DELETE') {
    const recordId = pathname.split('/')[3];
    try {
      console.log('🔥 [ATTENDANCE] Deleting record:', recordId);
      
      let record = await Attendance.findOne({ id: recordId });
      if (!record) {
        record = await Attendance.findById(recordId).catch(() => null);
      }
      
      if (record) {
        await Attendance.deleteOne({ _id: record._id });
        console.log('✅ [ATTENDANCE] Record deleted from MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, message: 'Record deleted' }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Record not found' }));
      }
    } catch (err) {
      console.error('❌ [ATTENDANCE] Error deleting record:', err);
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // ===== ROBOT ENDPOINTS =====
  
  // Get all robots
  if (pathname === '/api/robots' && req.method === 'GET') {
    try {
      const robots = await Robot.find({});
      console.log(`✅ [ROBOTS] Fetched ${robots.length} robots from MongoDB`);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: robots }));
    } catch (err) {
      console.error('❌ [ROBOTS] Error fetching robots:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Create robot
  if (pathname === '/api/robots' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const robotData = JSON.parse(body);
        console.log('🔥 [ROBOTS] Creating new robot:', robotData);
        
        const robot = new Robot(robotData);
        await robot.save();
        
        console.log('✅ [ROBOTS] Robot created in MongoDB:', robot._id);
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: robot }));
      } catch (err) {
        console.error('❌ [ROBOTS] Error creating robot:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Update robot
  if (pathname.startsWith('/api/robots/') && req.method === 'PUT') {
    const robotId = pathname.split('/')[3];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const updates = JSON.parse(body);
        console.log('🔥 [ROBOTS] Updating robot:', robotId, updates);
        
        let robot = await Robot.findOne({ id: robotId });
        if (!robot) {
          robot = await Robot.findById(robotId).catch(() => null);
        }
        
        if (!robot) {
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'Robot not found' }));
          return;
        }
        
        Object.assign(robot, updates);
        await robot.save();
        
        console.log('✅ [ROBOTS] Robot updated in MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: robot }));
      } catch (err) {
        console.error('❌ [ROBOTS] Error updating robot:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Delete robot
  if (pathname.startsWith('/api/robots/') && req.method === 'DELETE') {
    const robotId = pathname.split('/')[3];
    try {
      console.log('🔥 [ROBOTS] Deleting robot:', robotId);
      
      let robot = await Robot.findOne({ id: robotId });
      if (!robot) {
        robot = await Robot.findById(robotId).catch(() => null);
      }
      
      if (robot) {
        await Robot.deleteOne({ _id: robot._id });
        console.log('✅ [ROBOTS] Robot deleted from MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, message: 'Robot deleted' }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Robot not found' }));
      }
    } catch (err) {
      console.error('❌ [ROBOTS] Error deleting robot:', err);
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // ===== WAITER NOTIFICATION ENDPOINTS =====
  
  // Get waiter notifications (with optional filtering)
  if (pathname === '/api/waiter-notifications' && req.method === 'GET') {
    try {
      const { waiterId, status } = parsedUrl.query;
      
      // Build query filter
      const filter = {};
      if (waiterId) {
        filter.waiterId = waiterId;
      }
      if (status) {
        filter.status = status;
      }
      
      const notifications = await WaiterNotification.find(filter).sort({ createdAt: -1 });
      console.log(`✅ [NOTIFICATIONS] Fetched ${notifications.length} notifications from MongoDB`);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: notifications }));
    } catch (err) {
      console.error('❌ [NOTIFICATIONS] Error fetching notifications:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Create waiter notification
  if (pathname === '/api/waiter-notifications' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const notificationData = JSON.parse(body);
        console.log('🔥 [NOTIFICATIONS] Creating new notification:', notificationData);
        
        const notification = new WaiterNotification(notificationData);
        await notification.save();
        
        console.log('✅ [NOTIFICATIONS] Notification created in MongoDB:', notification._id);
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: notification }));
      } catch (err) {
        console.error('❌ [NOTIFICATIONS] Error creating notification:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Acknowledge notification (update status)
  if (pathname.match(/^\/api\/waiter-notifications\/[^\/]+\/acknowledge$/) && req.method === 'PUT') {
    const notificationId = pathname.split('/')[3];
    try {
      console.log('🔥 [NOTIFICATIONS] Acknowledging notification:', notificationId);
      
      const notification = await WaiterNotification.findByIdAndUpdate(
        notificationId,
        { 
          status: 'acknowledged',
          acknowledgedAt: new Date()
        },
        { new: true }
      );
      
      if (notification) {
        console.log('✅ [NOTIFICATIONS] Notification acknowledged in MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: notification }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Notification not found' }));
      }
    } catch (err) {
      console.error('❌ [NOTIFICATIONS] Error acknowledging notification:', err);
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Delete notification
  if (pathname.startsWith('/api/waiter-notifications/') && req.method === 'DELETE') {
    const notificationId = pathname.split('/')[3];
    try {
      console.log('🔥 [NOTIFICATIONS] Deleting notification:', notificationId);
      
      const notification = await WaiterNotification.findByIdAndDelete(notificationId);
      
      if (notification) {
        console.log('✅ [NOTIFICATIONS] Notification deleted from MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, message: 'Notification deleted' }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Notification not found' }));
      }
    } catch (err) {
      console.error('❌ [NOTIFICATIONS] Error deleting notification:', err);
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // ===== DASHBOARD ENDPOINT =====
  if (pathname === '/api/dashboard' && req.method === 'GET') {
    try {
      const totalOrders = await Order.countDocuments();
      const pendingOrders = await Order.countDocuments({ status: 'pending' });
      const activeTables = await Table.countDocuments({ status: { $in: ['occupied', 'call-pending'] } });
      
      res.writeHead(200);
      res.end(JSON.stringify({
        success: true,
        data: {
          todayRevenue: 2450.50,
          totalAsset: 15780.00,
          todayOrders: totalOrders,
          pendingOrders: pendingOrders,
          completedOrders: totalOrders - pendingOrders,
          activeTables: activeTables
        }
      }));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // ===== 404 NOT FOUND =====
  // If we reach here and it's an API request, return 404 JSON
  if (pathname.startsWith('/api/')) {
    res.writeHead(404);
    res.end(JSON.stringify({ success: false, error: 'Endpoint not found' }));
    return;
  }
  
  // For non-API requests, serve static files (frontend)
  let filePath = path.join(DIST_DIR, pathname);
  
  // If requesting root or directory, serve index.html
  if (pathname === '/' || pathname.endsWith('/')) {
    filePath = path.join(DIST_DIR, 'index.html');
  }
  
  // Check if it's a file request (has extension) or SPA route (no extension)
  const hasExtension = path.extname(filePath) !== '';
  
  if (!hasExtension) {
    // No extension = SPA route, serve index.html
    filePath = path.join(DIST_DIR, 'index.html');
  }
  
  serveStaticFile(filePath, res);
});

// Start server and connect to database
const startServer = async () => {
  await connectDB();
  
  server.listen(PORT, '0.0.0.0', () => {
    console.log('');
    console.log('🚀 ELOPIA Coffee Server Started');
    console.log(`📡 Server running on port ${PORT}`);
    console.log(`🌐 Health check: http://localhost:${PORT}/health`);
    console.log(`💾 Database: ${mongoose.connection.readyState === 1 ? 'Connected ✅' : 'Connecting...'}`);
    console.log(`🌍 Environment: ${NODE_ENV}`);
    console.log('');
    console.log('📋 Default Credentials:');
    console.log('   Admin: admin/admin');
    console.log('   Waiter 1: waiter1/waiter1');
    console.log('   Waiter 2: waiter2/waiter2');
    console.log('');
  });
};

startServer().catch(err => {
  console.error('❌ Failed to start server:', err);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 SIGTERM received, shutting down gracefully...');
  await mongoose.connection.close();
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});
