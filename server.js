// ELOPIA Coffee - MongoDB Backend Server
require('dotenv').config();
const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const JWT_SECRET = process.env.JWT_SECRET || 'elopia-coffee-secure-jwt-secret-2024';
const MONGODB_URI = process.env.MONGODB_URI 
  ? process.env.MONGODB_URI.replace('<db_password>', DB_PASSWORD)
  : 'mongodb://localhost:27017/elopia-coffee';

console.log('🚀 Starting ELOPIA Coffee Server v2.0 - Waiter Names Fixed...');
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
  assignedKitchen: { type: String, enum: ['kitchen1', 'kitchen2'] },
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
  options: { type: String }, // 🔥 NEW: Comma-separated options (e.g., "White, Medium, Black")
  createdAt: { type: Date, default: Date.now }
});

// Add indexes for better query performance
menuItemSchema.index({ categoryId: 1, isAvailable: 1 });
menuItemSchema.index({ name: 'text', description: 'text' });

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
  status: { type: String, enum: ['pending', 'preparing', 'ready', 'completed'], default: 'pending' }, // 🔥 REMOVED 'paid' - kitchen only
  paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' }, // 🔥 NEW: Separate payment tracking for cashier
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  createdBy: String,
  createdByName: String, // 🔥 NEW: Waiter's full name for display
  notes: String,
  assignedKitchen: { type: String, enum: ['kitchen1', 'kitchen2'], default: 'kitchen1' },
  createdAt: { type: Date, default: Date.now }
});

// Add indexes for better query performance
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ tableNumber: 1, status: 1 });
orderSchema.index({ createdBy: 1, createdAt: -1 });
orderSchema.index({ assignedKitchen: 1, status: 1, createdAt: -1 });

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
  waiterName: String, // 🔥 CRITICAL FIX: Waiter who created the order
  waiterId: String,   // 🔥 CRITICAL FIX: Waiter ID for filtering
  createdAt: { type: Date, default: Date.now }
});

// Add indexes for better query performance
financeTransactionSchema.index({ type: 1, date: -1 });
financeTransactionSchema.index({ status: 1, date: -1 });

const FinanceTransaction = mongoose.model('FinanceTransaction', financeTransactionSchema);

// Attendance Schema
const attendanceSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  employeeId: { type: String, required: true },
  employeeName: { type: String, required: true },
  date: String, // YYYY-MM-DD format
  checkIn: String, // ISO timestamp
  checkOut: String, // ISO timestamp
  status: { type: String, enum: ['present', 'absent', 'late', 'half-day'], default: 'present' },
  workHours: { type: Number, default: 0 },
  overtimeHours: { type: Number, default: 0 },
  notes: String,
  createdAt: { type: Date, default: Date.now }
});

// Add indexes for better query performance
attendanceSchema.index({ employeeId: 1, date: -1 });
attendanceSchema.index({ date: -1, status: 1 });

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

// Expense Schema (separate from FinanceTransaction for better categorization)
const expenseSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  category: { type: String, required: true, enum: ['Supplies', 'Utilities', 'Rent', 'Staff', 'Maintenance', 'Equipment', 'Marketing', 'Transportation', 'Other'] },
  description: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'completed'], default: 'pending' },
  approvedBy: String,
  approvedAt: Date,
  receipt: String,
  notes: String,
  createdBy: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});
expenseSchema.index({ createdAt: -1 });
expenseSchema.index({ category: 1, status: 1 });

const Expense = mongoose.model('Expense', expenseSchema);

// Waiter Assignment Schema
const waiterAssignmentSchema = new mongoose.Schema({
  waiterId: { type: String, required: true, index: true },
  waiterName: String,
  tableIds: [String],
  assignedAt: { type: Date, default: Date.now },
  assignedBy: String,
  shift: String,
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  kitchenId: { type: String, enum: ['kitchen1', 'kitchen2'], required: true, default: 'kitchen1' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});
waiterAssignmentSchema.index({ waiterId: 1, status: 1 });
waiterAssignmentSchema.index({ kitchenId: 1, status: 1 });

const WaiterAssignment = mongoose.model('WaiterAssignment', waiterAssignmentSchema);

// Customer Feedback Schema
const customerFeedbackSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  tableNumber: String,
  orderId: String,
  rating: { type: Number, required: true, min: 1, max: 5 },
  foodQuality: Number,
  serviceQuality: Number,
  cleanliness: Number,
  comment: String,
  category: { type: String, enum: ['excellent', 'good', 'average', 'poor'] },
  status: { type: String, enum: ['new', 'reviewed', 'resolved'], default: 'new' },
  reviewedBy: String,
  reviewedAt: Date,
  createdAt: { type: Date, default: Date.now }
});
customerFeedbackSchema.index({ createdAt: -1 });
customerFeedbackSchema.index({ rating: -1 });
customerFeedbackSchema.index({ status: 1 });

const CustomerFeedback = mongoose.model('CustomerFeedback', customerFeedbackSchema);

// System Settings Schema
const settingsSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: mongoose.Schema.Types.Mixed,
  category: { type: String, enum: ['general', 'payment', 'notification', 'kitchen', 'menu', 'system'], default: 'general' },
  dataType: { type: String, enum: ['string', 'number', 'boolean', 'json'], default: 'string' },
  description: String,
  isPublic: { type: Boolean, default: false },
  updatedBy: String,
  updatedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});
settingsSchema.index({ category: 1 });

const Settings = mongoose.model('Settings', settingsSchema);

// Short Links Schema (URL Obfuscation)
const shortLinkSchema = new mongoose.Schema({
  shortCode: { type: String, required: true, unique: true, index: true },
  originalUrl: { type: String, required: true },
  type: { type: String, enum: ['table', 'menu'], required: true },
  tableId: String,
  expiresAt: { type: Date, required: true },
  accessCount: { type: Number, default: 0 },
  lastAccessed: Date,
  createdAt: { type: Date, default: Date.now }
});
shortLinkSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
shortLinkSchema.index({ shortCode: 1, expiresAt: 1 });

const ShortLink = mongoose.model('ShortLink', shortLinkSchema);

// Link Redirects Schema (Numeric Links)
const linkRedirectSchema = new mongoose.Schema({
  linkId: { type: String, required: true, unique: true, index: true },
  targetUrl: { type: String, required: true },
  type: { type: String, enum: ['table', 'menu'], required: true },
  tableId: String,
  tableNumber: String,
  accessCount: { type: Number, default: 0 },
  lastAccessed: Date,
  expiresAt: { type: Date, default: () => new Date(Date.now() + 24 * 60 * 60 * 1000) },
  createdAt: { type: Date, default: Date.now }
});
linkRedirectSchema.index({ linkId: 1 });
linkRedirectSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const LinkRedirect = mongoose.model('LinkRedirect', linkRedirectSchema);

// General Notification Schema (enhanced version)
const notificationSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  userId: String,
  userRole: String,
  type: { type: String, enum: ['order-ready', 'table-call', 'kitchen-alert', 'system', 'payment', 'customer-feedback'], required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  data: mongoose.Schema.Types.Mixed,
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  status: { type: String, enum: ['unread', 'read', 'dismissed'], default: 'unread' },
  readAt: Date,
  dismissedAt: Date,
  expiresAt: Date,
  createdAt: { type: Date, default: Date.now }
});
notificationSchema.index({ userId: 1, status: 1, createdAt: -1 });
notificationSchema.index({ userRole: 1, status: 1, createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Notification = mongoose.model('Notification', notificationSchema);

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
          username: 'kitchen',
          password: 'kitchen',
          firstName: 'Kitchen',
          lastName: 'Staff',
          role: 'kitchen'
        },
        {
          username: 'waiter',
          password: 'waiter',
          firstName: 'Waiter',
          lastName: 'Staff',
          role: 'waiter'
        },
        {
          username: 'cashier',
          password: 'cashier',
          firstName: 'Cashier',
          lastName: 'Staff',
          role: 'cashier'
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
    
    // Initialize default settings
    const settingsCount = await Settings.countDocuments();
    if (settingsCount === 0) {
      console.log('🔧 Initializing default settings...');
      
      const defaultSettings = [
        { key: 'restaurant.name', value: 'ELOPIA Coffee', category: 'general', dataType: 'string', description: 'Restaurant name', isPublic: true },
        { key: 'restaurant.address', value: 'Addis Ababa, Ethiopia', category: 'general', dataType: 'string', description: 'Restaurant address', isPublic: true },
        { key: 'payment.vatRate', value: 15, category: 'payment', dataType: 'number', description: 'VAT rate in percentage', isPublic: false },
        { key: 'payment.currency', value: 'ETB', category: 'payment', dataType: 'string', description: 'Currency code', isPublic: true },
        { key: 'kitchen.displayDuration', value: 30, category: 'kitchen', dataType: 'number', description: 'Order display duration in minutes', isPublic: false },
        { key: 'notification.orderReadySound', value: true, category: 'notification', dataType: 'boolean', description: 'Play sound when order is ready', isPublic: false },
        { key: 'system.sessionTimeout', value: 480, category: 'system', dataType: 'number', description: 'Session timeout in minutes', isPublic: false },
        // Attendance work schedule settings
        { key: 'attendance.entranceTime', value: '08:00', category: 'attendance', dataType: 'string', description: 'Work entrance time (HH:MM)', isPublic: false },
        { key: 'attendance.exitTime', value: '17:00', category: 'attendance', dataType: 'string', description: 'Work exit time (HH:MM)', isPublic: false },
        { key: 'attendance.lateThreshold', value: '15', category: 'attendance', dataType: 'string', description: 'Late threshold in minutes', isPublic: false },
      ];
      
      await Settings.insertMany(defaultSettings);
      console.log('✅ Default settings created');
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
  // 🔥 ENHANCED CORS CONFIGURATION - Handle domain typo and cross-origin requests
  const origin = req.headers.origin || req.headers.referer || '*';
  
  // Allow both correct and typo domains, plus localhost
  const allowedOrigins = [
    'https://elopiacoffe.onrender.com',  // Correct domain (two f's)
    'https://elopiacofe.onrender.com',   // Typo domain #1 (one f)
    'https://elopiacof.onrender.com',    // 🔥 Typo domain #2 (missing 'fe')
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:3001'
  ];
  
  // 🔥 CRITICAL: Set CORS headers FIRST, before any other logic
  if (allowedOrigins.includes(origin)) {
    // For whitelisted origins, allow with credentials
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  } else {
    // For non-whitelisted origins, allow without credentials  
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  res.setHeader('Access-Control-Max-Age', '86400'); // Cache preflight for 24 hours
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, X-Content-Range');

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.writeHead(204); // No Content
    res.end();
    return;
  }
  
  // Set Content-Type for API routes only (not for static files)
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  
  // Set Content-Type for API routes only
  if (pathname.startsWith('/api/') || pathname === '/health') {
    res.setHeader('Content-Type', 'application/json');
  }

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

  // ===== SYSTEM ENDPOINTS =====
  
  // Get system logo (returns empty or default for now)
  if (pathname === '/api/system/logo' && req.method === 'GET') {
    res.writeHead(200);
    res.end(JSON.stringify({ 
      success: true, 
      data: null // No custom logo set, frontend will use default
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
        console.log('🔐 [LOGIN] Attempt:', username);
        
        // Find user by username
        const user = await User.findOne({ username });
        
        if (!user) {
          console.error('❌ [LOGIN] User not found:', username);
          res.writeHead(401);
          res.end(JSON.stringify({ success: false, error: 'Invalid username or password' }));
          return;
        }
        
        // Check if user is suspended before password check
        if (user.status === 'suspended') {
          console.warn('⚠️ [LOGIN] Suspended account:', username);
          res.writeHead(403);
          res.end(JSON.stringify({ success: false, error: 'Account is suspended. Please contact administrator.' }));
          return;
        }
        
        // Verify password - support both hashed and plain text (for migration)
        let passwordValid = false;
        console.log('🔍 [LOGIN] Password check for:', username);
        console.log('🔍 [LOGIN] Stored password starts with:', user.password.substring(0, 10));
        console.log('🔍 [LOGIN] Is hashed:', user.password.startsWith('$2b$') || user.password.startsWith('$2a$'));
        
        if (user.password.startsWith('$2b$') || user.password.startsWith('$2a$')) {
          // Bcrypt hashed password
          console.log('?? [LOGIN] Comparing with bcrypt...');
          passwordValid = await bcrypt.compare(password, user.password);
          console.log('?? [LOGIN] Bcrypt result:', passwordValid);
        } else {
          // Plain text password (legacy)
          console.log('?? [LOGIN] Comparing plain text...');
          passwordValid = (password === user.password);
          console.log('?? [LOGIN] Plain text result:', passwordValid);
          console.log('?? [LOGIN] Expected:', user.password, 'Got:', password);
          
          // Auto-migrate to hashed password
          if (passwordValid) {
            console.log('ðŸ"„ [LOGIN] Auto-migrating password to bcrypt for:', username);
            user.password = await bcrypt.hash(password, 10);
            await user.save();
          }
        }
        
        if (!passwordValid) {
          console.error('âŒ [LOGIN] Invalid password for:', username);
          res.writeHead(401);
          res.end(JSON.stringify({ success: false, error: 'Invalid username or password' }));
          return;
        }
        
        // Generate JWT token
        const token = jwt.sign(
          { 
            userId: user._id.toString(),
            username: user.username,
            role: user.role
          },
          JWT_SECRET,
          { expiresIn: '24h' }
        );
        
        console.log('âœ… [LOGIN] Success:', username, 'Role:', user.role);
        
        res.writeHead(200);
        res.end(JSON.stringify({
          success: true,
          data: {
            accessToken: token,
            refreshToken: token,
            user: {
              id: user._id.toString(),
              _id: user._id.toString(), // ? ADD: Include _id for frontend consistency
              username: user.username,
              firstName: user.firstName,
              lastName: user.lastName,
              role: user.role,
              assignedKitchen: user.assignedKitchen // 🔥 ADD: Include assignedKitchen for kitchen routing
            }
          }
        }));
      } catch (err) {
        console.error('âŒ [LOGIN] Error:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // 🔥 VERIFY PASSWORD - For admin delete confirmation
  if (pathname === '/api/auth/verify-password' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const { username, password } = JSON.parse(body);
        console.log('🔒 [VERIFY-PASSWORD] Verifying for user:', username);
        
        // Find user by username
        const user = await User.findOne({ username });
        
        if (!user) {
          console.error('❌ [VERIFY-PASSWORD] User not found:', username);
          res.writeHead(401);
          res.end(JSON.stringify({ success: false, error: 'Invalid credentials' }));
          return;
        }
        
        // Check if suspended
        if (user.status === 'suspended') {
          console.warn('⚠️ [VERIFY-PASSWORD] Account suspended:', username);
          res.writeHead(403);
          res.end(JSON.stringify({ success: false, error: 'Account is suspended' }));
          return;
        }
        
        // Verify password
        let passwordValid = false;
        
        if (user.password.startsWith('$2b$') || user.password.startsWith('$2a$')) {
          passwordValid = await bcrypt.compare(password, user.password);
        } else {
          passwordValid = password === user.password;
        }
        
        if (!passwordValid) {
          console.error('❌ [VERIFY-PASSWORD] Invalid password for:', username);
          res.writeHead(401);
          res.end(JSON.stringify({ success: false, error: 'Invalid credentials' }));
          return;
        }
        
        console.log('✅ [VERIFY-PASSWORD] Password verified for:', username);
        
        res.writeHead(200);
        res.end(JSON.stringify({
          success: true,
          message: 'Password verified',
          data: {
            userId: user._id.toString(),
            username: user.username,
            role: user.role
          }
        }));
      } catch (err) {
        console.error('❌ [VERIFY-PASSWORD] Error:', err);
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
        console.log('📝 [USER-CREATE] Received data:', JSON.stringify(userData));
        console.log('📝 [USER-CREATE] Role:', userData.role);
        console.log('📝 [USER-CREATE] assignedKitchen:', userData.assignedKitchen);
        
        const user = new User(userData);
        await user.save();
        
        console.log('✅ [USER-CREATE] Saved user:', user._id);
        console.log('✅ [USER-CREATE] Saved assignedKitchen:', user.assignedKitchen);
        
        const userResponse = user.toObject();
        delete userResponse.password;
        
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: userResponse }));
      } catch (err) {
        console.error('❌ [USER-CREATE] Error:', err);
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
        console.log('📝 [USER-UPDATE] User ID:', userId);
        console.log('📝 [USER-UPDATE] Updates:', JSON.stringify(updates));
        console.log('📝 [USER-UPDATE] assignedKitchen:', updates.assignedKitchen);
        
        // 🔒 SAFETY: Never accidentally clear the password
        // If password is undefined, null, or empty string, don't update it
        if (!updates.password || updates.password.trim() === '') {
          delete updates.password;
        }
        
        const user = await User.findByIdAndUpdate(userId, updates, { new: true }).select('-password');
        
        if (user) {
          console.log('✅ [USER-UPDATE] Updated user:', user._id);
          console.log('✅ [USER-UPDATE] Final assignedKitchen:', user.assignedKitchen);
          res.writeHead(200);
          res.end(JSON.stringify({ success: true, data: user }));
        } else {
          console.error('❌ [USER-UPDATE] User not found:', userId);
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'User not found' }));
        }
      } catch (err) {
        console.error('❌ [USER-UPDATE] Error:', err);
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
      
      // 🔥🔥🔥 AGGRESSIVE DEBUG: Check for options field
      const itemsWithOptions = items.filter(item => item.options && item.options.trim());
      console.log(`🔥🔥🔥 [MENU GET] Items WITH options: ${itemsWithOptions.length}`);
      if (itemsWithOptions.length > 0) {
        console.log(`🔥🔥🔥 [MENU GET] Sample with options:`, 
          itemsWithOptions.slice(0, 3).map(i => ({ name: i.name, options: i.options }))
        );
      } else {
        console.log(`🔥🔥🔥 [MENU GET] First 3 items structure:`,
          items.slice(0, 3).map(i => ({ name: i.name, options: i.options, hasOptions: !!i.options }))
        );
      }
      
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
        console.log('🔥🔥🔥 [MENU POST] Creating new item:', itemData);
        console.log('🔥🔥🔥 [MENU POST] Options field:', itemData.options);
        
        const item = new MenuItem(itemData);
        await item.save();
        
        console.log('✅ [MENU POST] Item created in MongoDB:', item._id);
        console.log('🔥🔥🔥 [MENU POST] Saved item options:', item.options);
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
        console.log('🔥🔥🔥 [MENU PUT] Updating item:', itemId);
        console.log('🔥🔥🔥 [MENU PUT] Updates:', JSON.stringify(updates, null, 2));
        console.log('🔥🔥🔥 [MENU PUT] Options in updates:', updates.options);
        
        // Try to find by id field first (custom ID), then by MongoDB _id
        let item = await MenuItem.findOne({ id: itemId });
        
        if (!item) {
          item = await MenuItem.findById(itemId).catch(() => null);
        }
        
        if (!item) {
          console.log('❌ [MENU PUT] Item not found:', itemId);
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'Item not found' }));
          return;
        }
        
        console.log('🔥🔥🔥 [MENU PUT] Before update - item.options:', item.options);
        Object.assign(item, updates);
        console.log('🔥🔥🔥 [MENU PUT] After assign - item.options:', item.options);
        await item.save();
        console.log('🔥🔥🔥 [MENU PUT] After save - item.options:', item.options);
        
        console.log('✅ [MENU PUT] Item updated in MongoDB');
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

  // ===== DEBUG ENDPOINTS =====
  
  // Debug: Get full order document
  if (pathname.startsWith('/api/debug/order/') && req.method === 'GET') {
    const orderId = pathname.split('/')[4];
    try {
      console.log('[DEBUG] Looking up order:', orderId);
      let order = await Order.findOne({ id: orderId });
      if (!order && orderId.length === 24) {
        order = await Order.findById(orderId).catch(() => null);
      }
      if (order) {
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: order, debug: { _id: order._id, id: order.id } }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Order not found' }));
      }
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }
  
  // Debug: Get waiter assignments
  if (pathname.startsWith('/api/debug/waiter-assignment/') && req.method === 'GET') {
    const waiterId = pathname.split('/')[4];
    try {
      console.log('[DEBUG] Looking up assignments for waiter:', waiterId);
      const assignments = await WaiterAssignment.find({ waiterId: waiterId, status: 'active' });
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: assignments, count: assignments.length }));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }
  
  // Debug: Test routing
  if (pathname === '/api/debug/test-routing' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const { waiterId, tableId, tableNumber } = JSON.parse(body);
        console.log('[DEBUG] Testing routing for:', { waiterId, tableId, tableNumber });
        const kitchenId = await getWaiterKitchenAssignment(waiterId, tableNumber, tableId);
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, result: kitchenId, input: { waiterId, tableId, tableNumber } }));
      } catch (err) {
        res.writeHead(500);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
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
  
  // Get all waiter calls - WITH PENDING STATUS FILTER
  if (pathname === '/api/waiter-calls' && req.method === 'GET') {
    try {
      // Only return pending or accepted calls (not completed)
      const calls = await WaiterCall.find({ 
        status: { $in: ['pending', 'accepted'] } 
      }).sort({ timestamp: -1 });
      
      console.log(`✅ [WAITER-CALLS] Fetched ${calls.length} active calls from MongoDB`);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: calls }));
    } catch (err) {
      console.error('❌ [WAITER-CALLS] Error fetching calls:', err);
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
        console.log('📞 [WAITER-CALLS] Creating new call:', callData);
        
        // CRITICAL FIX: Look up which waiter is assigned to this table
        let assignedWaiterId = null;
        if (callData.tableId) {
          try {
            // Try to find table by MongoDB _id first, then by custom id field
            let table = await Table.findById(callData.tableId).catch(() => null);
            if (!table) {
              table = await Table.findOne({ id: callData.tableId });
            }
            
            if (table && table.assignedWaiterId && table.assignedWaiterId !== 'UNASSIGNED') {
              assignedWaiterId = table.assignedWaiterId;
              console.log('📞 [WAITER-CALLS] Found assigned waiter for table:', table.number, '→', assignedWaiterId);
            } else {
              console.log('⚠️ [WAITER-CALLS] Table has no waiter assignment:', callData.tableId);
            }
          } catch (err) {
            console.error('❌ [WAITER-CALLS] Error looking up table assignment:', err);
          }
        }
        
        // Create call with assignedWaiterId
        const call = new WaiterCall({
          ...callData,
          assignedWaiterId: assignedWaiterId // CRITICAL: Save the waiter assignment
        });
        await call.save();
        
        console.log('✅ [WAITER-CALLS] Call created with waiter assignment:', call._id, 'waiterId:', assignedWaiterId);
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: call }));
      } catch (err) {
        console.error('❌ [WAITER-CALLS] Error creating call:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Update waiter call (e.g., accept call, complete call)
  if (pathname.startsWith('/api/waiter-calls/') && req.method === 'PUT') {
    const callId = pathname.split('/')[3];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const updates = JSON.parse(body);
        console.log('📞 [WAITER-CALLS] Updating call:', callId, updates);
        
        // Find by MongoDB _id or custom id field
        let call = await WaiterCall.findById(callId).catch(() => null);
        if (!call) {
          call = await WaiterCall.findOne({ id: callId });
        }
        
        if (!call) {
          console.error('❌ [WAITER-CALLS] Call not found:', callId);
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'Call not found' }));
          return;
        }
        
        // Update fields
        Object.assign(call, updates);
        if (updates.status === 'accepted' && !call.acceptedAt) {
          call.acceptedAt = new Date().toISOString();
        }
        await call.save();
        
        console.log('✅ [WAITER-CALLS] Call updated:', call._id, 'Status:', call.status);
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: call }));
      } catch (err) {
        console.error('❌ [WAITER-CALLS] Error updating call:', err);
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
      console.log('📞 [WAITER-CALLS] Deleting call:', callId);
      
      // Find by MongoDB _id or custom id field
      let call = await WaiterCall.findById(callId).catch(() => null);
      if (!call) {
        call = await WaiterCall.findOne({ id: callId });
      }
      
      if (call) {
        await call.deleteOne();
        console.log('✅ [WAITER-CALLS] Call deleted:', callId);
      }
      
      res.writeHead(200);
      res.end(JSON.stringify({ success: true }));
    } catch (err) {
      console.error('❌ [WAITER-CALLS] Error deleting call:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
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
  
  // Helper function to determine kitchen based on order item categories
  // ⭐⭐⭐ ULTRA AGGRESSIVE CATEGORY-BASED ROUTING ⭐⭐⭐
  async function determineKitchenByCategories(orderItems) {
    console.log(`[KITCHEN-ROUTING] 🔥🔥🔥 ULTRA AGGRESSIVE ROUTING START 🔥🔥🔥`);
    console.log(`[KITCHEN-ROUTING] Processing ${orderItems.length} items`);
    
    // CRITICAL: Kitchen 2 handles food, traditional, AND extra
    const KITCHEN_2_CATEGORIES = ['food', 'traditional', 'extra'];
    
    // CRITICAL: Kitchen 1 handles drinks and coffee powder
    const KITCHEN_1_CATEGORIES = ['hot-drink', 'ice-drink', 'juice', 'soft-drink', 'coffee-powder'];
    
    // 🔥🔥🔥 EXCEPTION: Cup items that belong to Kitchen 1 even if from "extra" category
    const KITCHEN_1_CUP_NAMES = [
      'ትልቁ ካፕ / Big Cup',
      'ትንሹ ካፕ / Small Cup',
      'የጁስ ካፕ / Juice Cup'
    ];
    
    let hasKitchen2Items = false;
    let hasKitchen1Items = false;
    
    try {
      for (const item of orderItems) {
        console.log(`[KITCHEN-ROUTING] 🔍 Checking item: "${item.name}" (id: ${item.id})`);
        
        // Try to find menu item by custom id field FIRST, then by MongoDB _id
        let menuItem = await MenuItem.findOne({ id: item.id });
        
        if (!menuItem) {
          console.log(`[KITCHEN-ROUTING] ⚠️ Not found by custom id, trying MongoDB _id...`);
          try {
            menuItem = await MenuItem.findById(item.id);
          } catch (err) {
            console.log(`[KITCHEN-ROUTING] ⚠️ Not found by _id either: ${err.message}`);
          }
        }
        
        if (!menuItem) {
          console.log(`[KITCHEN-ROUTING] ❌ MenuItem NOT FOUND for id: ${item.id}, skipping this item`);
          continue;
        }
        
        const categoryId = menuItem.categoryId || '';
        const itemName = menuItem.name || item.name || '';
        console.log(`[KITCHEN-ROUTING] ✅ MenuItem found: "${itemName}"`);
        console.log(`[KITCHEN-ROUTING] 📋 CategoryId: "${categoryId}"`);
        
        // 🔥 EXCEPTION CHECK: Is this a cup item that should go to Kitchen 1?
        const isCupItem = KITCHEN_1_CUP_NAMES.some(cupName => 
          itemName.includes(cupName) || cupName.includes(itemName)
        );
        
        if (isCupItem) {
          hasKitchen1Items = true;
          console.log(`[KITCHEN-ROUTING] 🥤 CUP EXCEPTION: "${itemName}" goes to KITCHEN 1 (even though category is "${categoryId}")`);
          continue; // Skip to next item, don't route to Kitchen 2
        }
        
        // CRITICAL CHECK: Is this a Kitchen 2 item (food, traditional, or extra)?
        if (KITCHEN_2_CATEGORIES.includes(categoryId)) {
          hasKitchen2Items = true;
          console.log(`[KITCHEN-ROUTING] 🍴🍴🍴 FOOD/TRADITIONAL/EXTRA DETECTED! 🍴🍴🍴`);
          console.log(`[KITCHEN-ROUTING] 🍴 Category "${categoryId}" belongs to KITCHEN 2`);
          console.log(`[KITCHEN-ROUTING] 🍴 IMMEDIATE DECISION: Route to kitchen2`);
          return 'kitchen2';  // IMMEDIATE RETURN - Food/extra takes priority!
        }
        
        // Check if it's a Kitchen 1 item
        if (KITCHEN_1_CATEGORIES.includes(categoryId)) {
          hasKitchen1Items = true;
          console.log(`[KITCHEN-ROUTING] ☕ Category "${categoryId}" belongs to KITCHEN 1`);
        } else {
          console.log(`[KITCHEN-ROUTING] ⚠️ Unknown category: "${categoryId}" - will default to Kitchen 1`);
        }
      }
      
      // If we get here, NO food/traditional/extra items were found (excluding cup exceptions)
      console.log(`[KITCHEN-ROUTING] 🔥 FINAL DECISION LOGIC:`);
      console.log(`[KITCHEN-ROUTING]   - Has Kitchen 2 items (food/traditional/extra): ${hasKitchen2Items}`);
      console.log(`[KITCHEN-ROUTING]   - Has Kitchen 1 items (drinks/other): ${hasKitchen1Items}`);
      
      if (hasKitchen2Items) {
        console.log(`[KITCHEN-ROUTING] ✅✅✅ ROUTING TO: kitchen2 (FOOD/TRADITIONAL)`);
        return 'kitchen2';
      } else {
        console.log(`[KITCHEN-ROUTING] ✅✅✅ ROUTING TO: kitchen1 (DRINKS/OTHER)`);
        return 'kitchen1';
      }
    } catch (err) {
      console.error('[KITCHEN-ROUTING] ❌❌❌ CRITICAL ERROR:', err);
      console.error('[KITCHEN-ROUTING] Stack:', err.stack);
      // Default to kitchen1 on error
      console.log('[KITCHEN-ROUTING] ⚠️ Error occurred, defaulting to kitchen1');
      return 'kitchen1';
    }
  }
      
  
  // Get all orders
  if (pathname === '/api/orders' && req.method === 'GET') {
    try {
      const urlParams = new URL(req.url, `http://${req.headers.host}`);
      const assignedKitchen = urlParams.searchParams.get('assignedKitchen');
      
      const query = {};
      if (assignedKitchen) {
        query.assignedKitchen = assignedKitchen;
      }
      
      const orders = await Order.find(query).sort({ createdAt: -1 });
      console.log(`✅ [ORDERS] Fetched ${orders.length} orders from MongoDB${assignedKitchen ? ` (filtered by ${assignedKitchen})` : ''}`);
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
        console.log('🔥🔥🔥 [ORDER-SPLIT] ULTRA AGGRESSIVE ORDER SPLITTING START 🔥🔥🔥');
        console.log('🔥 [ORDER-SPLIT] Received order with', orderData.items?.length || 0, 'items');
        
        // ⭐⭐⭐ CRITICAL: SPLIT ORDER BY CATEGORY ⭐⭐⭐
        // Kitchen 1 items: hot-drink, ice-drink, juice, soft-drink, coffee-powder
        // Kitchen 2 items: food, traditional, extra
        // EXCEPTION: These cup items from "extra" category go to Kitchen 1
        
        const KITCHEN_1_CATEGORIES = ['hot-drink', 'ice-drink', 'juice', 'soft-drink', 'coffee-powder'];
        const KITCHEN_2_CATEGORIES = ['food', 'traditional', 'extra'];
        
        // 🔥🔥🔥 EXCEPTION: Cup items that belong to Kitchen 1 even if from "extra" category
        const KITCHEN_1_CUP_NAMES = [
          'ትልቁ ካፕ / Big Cup',
          'ትንሹ ካፕ / Small Cup',
          'የጁስ ካፕ / Juice Cup'
        ];
        
        const kitchen1Items = [];
        const kitchen2Items = [];
        
        // Categorize each item
        if (orderData.items && orderData.items.length > 0) {
          for (const item of orderData.items) {
            console.log(`🔍 [ORDER-SPLIT] Processing item: "${item.name}" (id: ${item.id})`);
            
            // Look up menu item to get category
            let menuItem = await MenuItem.findOne({ id: item.id });
            if (!menuItem) {
              try {
                menuItem = await MenuItem.findById(item.id);
              } catch (err) {
                console.log(`⚠️ [ORDER-SPLIT] MenuItem not found: ${item.id}`);
              }
            }
            
            if (menuItem) {
              const categoryId = menuItem.categoryId || '';
              const itemName = menuItem.name || item.name || '';
              console.log(`📋 [ORDER-SPLIT] Item "${itemName}" has category: "${categoryId}"`);
              
              // 🔥 EXCEPTION CHECK: Is this a cup item that should go to Kitchen 1?
              const isCupItem = KITCHEN_1_CUP_NAMES.some(cupName => 
                itemName.includes(cupName) || cupName.includes(itemName)
              );
              
              if (isCupItem) {
                kitchen1Items.push(item);
                console.log(`🥤 [ORDER-SPLIT] ➡️ KITCHEN 1 (CUP EXCEPTION - even though category is "${categoryId}")`);
              } else if (KITCHEN_2_CATEGORIES.includes(categoryId)) {
                kitchen2Items.push(item);
                console.log(`🍴 [ORDER-SPLIT] ➡️ KITCHEN 2 (food/traditional/extra)`);
              } else if (KITCHEN_1_CATEGORIES.includes(categoryId)) {
                kitchen1Items.push(item);
                console.log(`☕ [ORDER-SPLIT] ➡️ KITCHEN 1 (drinks/other)`);
              } else {
                // Unknown category - default to Kitchen 1
                kitchen1Items.push(item);
                console.log(`⚠️ [ORDER-SPLIT] ➡️ KITCHEN 1 (unknown category, defaulting)`);
              }
            } else {
              // Item not found in menu - default to Kitchen 1
              kitchen1Items.push(item);
              console.log(`❌ [ORDER-SPLIT] ➡️ KITCHEN 1 (menu item not found, defaulting)`);
            }
          }
        }
        
        console.log(`\n🔥 [ORDER-SPLIT] SPLIT RESULTS:`);
        console.log(`☕ Kitchen 1 items: ${kitchen1Items.length}`);
        console.log(`🍴 Kitchen 2 items: ${kitchen2Items.length}`);
        
        // 🔥🔥🔥 AGGRESSIVE FIX: ALWAYS fetch waiter name and populate createdByName
        if (orderData.createdBy) {
          try {
            console.log(`👤 [ORDER-SPLIT] Looking up waiter for ID: ${orderData.createdBy}`);
            const waiter = await User.findById(orderData.createdBy);
            if (waiter) {
              orderData.createdByName = `${waiter.firstName} ${waiter.lastName}`.trim();
              console.log(`✅ [ORDER-SPLIT] Resolved waiter name: ${orderData.createdByName} for ID: ${orderData.createdBy}`);
            } else {
              console.warn(`⚠️ [ORDER-SPLIT] Waiter not found for ID: ${orderData.createdBy}`);
              orderData.createdByName = 'Unknown Waiter';
            }
          } catch (err) {
            console.error(`❌ [ORDER-SPLIT] Error fetching waiter: ${err.message}`);
            orderData.createdByName = 'Unknown Waiter';
          }
        } else {
          console.warn(`⚠️ [ORDER-SPLIT] No createdBy field in orderData`);
          orderData.createdByName = 'Unknown Waiter';
        }
        
        const createdOrders = [];
        
        // ⭐ CREATE KITCHEN 1 ORDER (if has items)
        if (kitchen1Items.length > 0) {
          const kitchen1Order = {
            ...orderData,
            items: kitchen1Items,
            totalAmount: kitchen1Items.reduce((sum, item) => sum + (item.price || 0), 0),
            assignedKitchen: 'kitchen1',
            id: `order-${Date.now()}-k1`,
            orderNumber: `#${String(Date.now()).slice(-4)}K1`
          };
          
          console.log(`\n☕☕☕ [ORDER-SPLIT] Creating KITCHEN 1 order with ${kitchen1Items.length} items`);
          console.log(`☕ Order ID: ${kitchen1Order.id}`);
          console.log(`☕ Items:`, kitchen1Items.map(i => i.name).join(', '));
          
          const order1 = new Order(kitchen1Order);
          await order1.save();
          createdOrders.push(order1);
          
          console.log(`✅ [ORDER-SPLIT] Kitchen 1 order created: ${order1._id}`);
        }
        
        // ⭐ CREATE KITCHEN 2 ORDER (if has items)
        if (kitchen2Items.length > 0) {
          const kitchen2Order = {
            ...orderData,
            items: kitchen2Items,
            totalAmount: kitchen2Items.reduce((sum, item) => sum + (item.price || 0), 0),
            assignedKitchen: 'kitchen2',
            id: `order-${Date.now()}-k2`,
            orderNumber: `#${String(Date.now()).slice(-4)}K2`
          };
          
          console.log(`\n🍴🍴🍴 [ORDER-SPLIT] Creating KITCHEN 2 order with ${kitchen2Items.length} items`);
          console.log(`🍴 Order ID: ${kitchen2Order.id}`);
          console.log(`🍴 Items:`, kitchen2Items.map(i => i.name).join(', '));
          
          const order2 = new Order(kitchen2Order);
          await order2.save();
          createdOrders.push(order2);
          
          console.log(`✅ [ORDER-SPLIT] Kitchen 2 order created: ${order2._id}`);
        }
        
        console.log(`\n🎉🎉🎉 [ORDER-SPLIT] SPLIT COMPLETE: ${createdOrders.length} orders created`);
        console.log(`🔥🔥🔥 [ORDER-SPLIT] ULTRA AGGRESSIVE ORDER SPLITTING END 🔥🔥🔥\n`);
        
        // Return all created orders
        res.writeHead(201);
        res.end(JSON.stringify({ 
          success: true, 
          data: createdOrders,
          split: createdOrders.length > 1,
          kitchen1Items: kitchen1Items.length,
          kitchen2Items: kitchen2Items.length
        }));
      } catch (err) {
        console.error('❌❌❌ [ORDER-SPLIT] CRITICAL ERROR:', err);
        console.error('Stack:', err.stack);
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
          console.log(`[ORDERS-PUT] Trying strategy: ${strategy.name}`);
          order = await strategy.query();
          if (order) {
            console.log(`[ORDERS-PUT] FOUND with strategy: ${strategy.name}`);
            console.log(`[ORDERS-PUT] Order details: _id=${order._id}, id=${order.id}, orderNumber=${order.orderNumber}`);
            break;
          } else {
            console.log(`[ORDERS-PUT] Strategy failed: ${strategy.name}`);
          }
        }
        
        if (!order) {
          console.error('[ORDERS-PUT] Order NOT FOUND after ALL strategies');
          console.error('[ORDERS-PUT] Requested orderId:', orderId);
          
          // DIAGNOSTIC: List all orders in DB
          const allOrders = await Order.find({}).limit(5);
          console.log('[ORDERS-PUT] Sample orders in DB:');
          allOrders.forEach(o => {
            console.log(`  - _id: ${o._id}, id: ${o.id}, orderNumber: ${o.orderNumber}, status: ${o.status}`);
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
          console.log(`[KITCHEN] Order ${orderId} status updated: ${updates.status} (Kitchen: ${order.assignedKitchen})`);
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
  }

  // Delete order
  if (pathname.startsWith('/api/orders/') && req.method === 'DELETE') {
    const orderId = pathname.split('/')[3];
    try {
      console.log('🔥 [ORDERS] DELETE request received for order:', orderId);
      console.log('🔥 [ORDERS] Full pathname:', pathname);
      
      let order = await Order.findOne({ id: orderId });
      console.log('🔥 [ORDERS] findOne({ id }) result:', order ? 'FOUND' : 'NOT FOUND');
      
      if (!order) {
        order = await Order.findById(orderId).catch(() => null);
        console.log('🔥 [ORDERS] findById() result:', order ? 'FOUND' : 'NOT FOUND');
      }
      
      if (order) {
        console.log('🔥 [ORDERS] Deleting order with _id:', order._id);
        const deleteResult = await Order.deleteOne({ _id: order._id });
        console.log('✅ [ORDERS] Delete result:', deleteResult);
        console.log('✅ [ORDERS] Order deleted from MongoDB successfully');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, message: 'Order deleted' }));
      } else {
        console.error('❌ [ORDERS] Order not found in database:', orderId);
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: 'Order not found' }));
      }
    } catch (err) {
      console.error('❌ [ORDERS] Error deleting order:', err);
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // 🔥🔥🔥 MIGRATION: Populate createdByName for existing orders
  if (pathname === '/api/orders/migrate-waiter-names' && req.method === 'POST') {
    try {
      console.log('🔥🔥🔥 [MIGRATION] Starting waiter name migration...');
      
      // Find all orders without createdByName
      const ordersToMigrate = await Order.find({
        $or: [
          { createdByName: { $exists: false } },
          { createdByName: null },
          { createdByName: '' },
          { createdByName: 'Unknown Waiter' }
        ]
      });
      
      console.log(`📊 [MIGRATION] Found ${ordersToMigrate.length} orders to migrate`);
      
      let successCount = 0;
      let failCount = 0;
      let unknownCount = 0;
      
      for (const order of ordersToMigrate) {
        try {
          if (!order.createdBy) {
            console.warn(`⚠️ [MIGRATION] Order ${order.orderNumber} has no createdBy field`);
            order.createdByName = 'Unknown Waiter';
            await order.save();
            unknownCount++;
            continue;
          }
          
          // Look up waiter
          const waiter = await User.findById(order.createdBy);
          
          if (waiter) {
            const name = `${waiter.firstName} ${waiter.lastName}`.trim();
            order.createdByName = name;
            await order.save();
            console.log(`✅ [MIGRATION] Order ${order.orderNumber}: ${order.createdBy} → ${name}`);
            successCount++;
          } else {
            console.warn(`⚠️ [MIGRATION] Order ${order.orderNumber}: Waiter not found (${order.createdBy})`);
            order.createdByName = 'Unknown Waiter';
            await order.save();
            unknownCount++;
          }
        } catch (err) {
          console.error(`❌ [MIGRATION] Error migrating order ${order.orderNumber}:`, err.message);
          failCount++;
        }
      }
      
      console.log(`🎉 [MIGRATION] Complete! Success: ${successCount}, Unknown: ${unknownCount}, Failed: ${failCount}`);
      
      res.writeHead(200);
      res.end(JSON.stringify({
        success: true,
        message: 'Migration complete',
        stats: {
          total: ordersToMigrate.length,
          success: successCount,
          unknown: unknownCount,
          failed: failCount
        }
      }));
    } catch (err) {
      console.error('❌ [MIGRATION] Migration failed:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // ===== WAITER ASSIGNMENT ENDPOINTS =====
  
  // FIX: Cleanup orphaned orders - assign kitchen1 to orders without assignedKitchen
  if (pathname === '/api/orders/fix-orphaned' && req.method === 'POST') {
    try {
      console.log('?? [ORDERS] Fixing orphaned orders without assignedKitchen...');
      
      const result = await Order.updateMany(
        { $or: [{ assignedKitchen: { $exists: false } }, { assignedKitchen: null }, { assignedKitchen: '' }] },
        { $set: { assignedKitchen: 'kitchen1' } }
      );
      
      console.log(`? [ORDERS] Fixed ${result.modifiedCount} orphaned orders, set to kitchen1`);
      res.writeHead(200);
      res.end(JSON.stringify({ 
        success: true, 
        message: `Fixed ${result.modifiedCount} orphaned orders`,
        modifiedCount: result.modifiedCount 
      }));
    } catch (err) {
      console.error('? [ORDERS] Error fixing orphaned orders:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }
  
  // Get waiter assignments
  if (pathname === '/api/waiter-assignments' && req.method === 'GET') {
    try {
      const urlParams = new URL(req.url, `http://${req.headers.host}`);
      const kitchenId = urlParams.searchParams.get('kitchenId');
      const waiterId = urlParams.searchParams.get('waiterId');
      const status = urlParams.searchParams.get('status');
      
      const query = {};
      if (kitchenId) query.kitchenId = kitchenId;
      if (waiterId) query.waiterId = waiterId;
      if (status) query.status = status;
      else query.status = 'active'; // Default to active if not specified
      
      const assignments = await WaiterAssignment.find(query);
      console.log(`? [ASSIGNMENT] Fetched ${assignments.length} assignments from MongoDB (filters: ${JSON.stringify(query)})`);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: assignments }));
    } catch (err) {
      console.error('❌ [WAITER-ASSIGN] Error fetching assignments:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Create/Update waiter assignment
  if (pathname === '/api/waiter-assignments' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const assignmentData = JSON.parse(body);
        console.log('🔥 [WAITER-ASSIGN] Creating/updating assignment:', assignmentData);
        
        // Find existing assignment for this waiter AND kitchen
        console.log(`?? [ASSIGNMENT] Looking for existing: waiterId=${assignmentData.waiterId}, kitchenId=${assignmentData.kitchenId}`);
        const existing = await WaiterAssignment.findOne({ 
          waiterId: assignmentData.waiterId,
          kitchenId: assignmentData.kitchenId,
          status: 'active'
        });
        
        if (existing) {
          // Update existing assignment
          Object.assign(existing, {
            ...assignmentData,
            updatedAt: new Date()
          });
          await existing.save();
          console.log(`? [ASSIGNMENT] Updated ${assignmentData.kitchenId}: waiterId=${assignmentData.waiterId}, tables=${assignmentData.tableIds.join(',')}`);
          res.writeHead(200);
          res.end(JSON.stringify({ success: true, data: existing }));
        } else {
          // Create new assignment
          const assignment = new WaiterAssignment(assignmentData);
          await assignment.save();
          console.log(`? [ASSIGNMENT] Created ${assignmentData.kitchenId}: waiterId=${assignmentData.waiterId}, tables=${assignmentData.tableIds.join(',')}`);
          res.writeHead(201);
          res.end(JSON.stringify({ success: true, data: assignment }));
        }
      } catch (err) {
        console.error('❌ [WAITER-ASSIGN] Error saving assignment:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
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

  // ===== EXPENSE ENDPOINTS =====
  
  // Get all expenses
  if (pathname === '/api/expenses' && req.method === 'GET') {
    try {
      const { category, status, startDate, endDate } = parsedUrl.query;
      const filter = {};
      
      if (category) filter.category = category;
      if (status) filter.status = status;
      if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) filter.createdAt.$gte = new Date(startDate);
        if (endDate) filter.createdAt.$lte = new Date(endDate);
      }
      
      const expenses = await Expense.find(filter).sort({ createdAt: -1 });
      console.log(`✅ [EXPENSES] Fetched ${expenses.length} expenses from MongoDB`);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: expenses }));
    } catch (err) {
      console.error('❌ [EXPENSES] Error fetching expenses:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Create expense
  if (pathname === '/api/expenses' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const expenseData = JSON.parse(body);
        console.log('🔥 [EXPENSES] Creating new expense:', expenseData);
        
        const expense = new Expense(expenseData);
        await expense.save();
        
        console.log('✅ [EXPENSES] Expense created in MongoDB:', expense._id);
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: expense }));
      } catch (err) {
        console.error('❌ [EXPENSES] Error creating expense:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Update expense
  if (pathname.startsWith('/api/expenses/') && !pathname.endsWith('/approve') && !pathname.endsWith('/reject') && req.method === 'PUT') {
    const expenseId = pathname.split('/')[3];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const updates = JSON.parse(body);
        console.log('🔥 [EXPENSES] Updating expense:', expenseId, updates);
        
        let expense = await Expense.findOne({ id: expenseId });
        if (!expense) {
          expense = await Expense.findById(expenseId).catch(() => null);
        }
        
        if (!expense) {
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'Expense not found' }));
          return;
        }
        
        Object.assign(expense, updates);
        expense.updatedAt = new Date();
        await expense.save();
        
        console.log('✅ [EXPENSES] Expense updated in MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: expense }));
      } catch (err) {
        console.error('❌ [EXPENSES] Error updating expense:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Approve expense
  if (pathname.match(/^\/api\/expenses\/[^\/]+\/approve$/) && req.method === 'PUT') {
    const expenseId = pathname.split('/')[3];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const { approvedBy } = JSON.parse(body);
        console.log('🔥 [EXPENSES] Approving expense:', expenseId);
        
        let expense = await Expense.findOne({ id: expenseId });
        if (!expense) {
          expense = await Expense.findById(expenseId).catch(() => null);
        }
        
        if (!expense) {
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'Expense not found' }));
          return;
        }
        
        expense.status = 'approved';
        expense.approvedBy = approvedBy;
        expense.approvedAt = new Date();
        expense.updatedAt = new Date();
        await expense.save();
        
        console.log('✅ [EXPENSES] Expense approved in MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: expense }));
      } catch (err) {
        console.error('❌ [EXPENSES] Error approving expense:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Reject expense
  if (pathname.match(/^\/api\/expenses\/[^\/]+\/reject$/) && req.method === 'PUT') {
    const expenseId = pathname.split('/')[3];
    try {
      console.log('🔥 [EXPENSES] Rejecting expense:', expenseId);
      
      let expense = await Expense.findOne({ id: expenseId });
      if (!expense) {
        expense = await Expense.findById(expenseId).catch(() => null);
      }
      
      if (!expense) {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Expense not found' }));
        return;
      }
      
      expense.status = 'rejected';
      expense.updatedAt = new Date();
      await expense.save();
      
      console.log('✅ [EXPENSES] Expense rejected in MongoDB');
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: expense }));
    } catch (err) {
      console.error('❌ [EXPENSES] Error rejecting expense:', err);
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Delete expense
  if (pathname.startsWith('/api/expenses/') && req.method === 'DELETE') {
    const expenseId = pathname.split('/')[3];
    try {
      console.log('🔥 [EXPENSES] Deleting expense:', expenseId);
      
      let expense = await Expense.findOne({ id: expenseId });
      if (!expense) {
        expense = await Expense.findById(expenseId).catch(() => null);
      }
      
      if (expense) {
        await Expense.deleteOne({ _id: expense._id });
        console.log('✅ [EXPENSES] Expense deleted from MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, message: 'Expense deleted' }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Expense not found' }));
      }
    } catch (err) {
      console.error('❌ [EXPENSES] Error deleting expense:', err);
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Get expense summary
  if (pathname === '/api/expenses/summary' && req.method === 'GET') {
    try {
      const totalExpenses = await Expense.aggregate([
        { $match: { status: 'approved' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);
      
      const byCategory = await Expense.aggregate([
        { $match: { status: 'approved' } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } }
      ]);
      
      res.writeHead(200);
      res.end(JSON.stringify({
        success: true,
        data: {
          totalExpenses: totalExpenses[0]?.total || 0,
          byCategory: byCategory
        }
      }));
    } catch (err) {
      console.error('❌ [EXPENSES] Error fetching summary:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }



  // ===== CUSTOMER FEEDBACK ENDPOINTS =====
  
  // Get all feedback
  if (pathname === '/api/customer-feedback' && req.method === 'GET') {
    try {
      const { status, rating, startDate, endDate } = parsedUrl.query;
      const filter = {};
      
      if (status) filter.status = status;
      if (rating) filter.rating = parseInt(rating);
      if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) filter.createdAt.$gte = new Date(startDate);
        if (endDate) filter.createdAt.$lte = new Date(endDate);
      }
      
      const feedback = await CustomerFeedback.find(filter).sort({ createdAt: -1 });
      console.log(`✅ [FEEDBACK] Fetched ${feedback.length} feedback entries from MongoDB`);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: feedback }));
    } catch (err) {
      console.error('❌ [FEEDBACK] Error fetching feedback:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Submit feedback
  if (pathname === '/api/customer-feedback' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const feedbackData = JSON.parse(body);
        console.log('🔥 [FEEDBACK] Submitting new feedback:', feedbackData);
        
        // Auto-categorize based on rating
        if (!feedbackData.category) {
          if (feedbackData.rating >= 4.5) feedbackData.category = 'excellent';
          else if (feedbackData.rating >= 3.5) feedbackData.category = 'good';
          else if (feedbackData.rating >= 2.5) feedbackData.category = 'average';
          else feedbackData.category = 'poor';
        }
        
        const feedback = new CustomerFeedback(feedbackData);
        await feedback.save();
        
        console.log('✅ [FEEDBACK] Feedback submitted to MongoDB:', feedback._id);
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: feedback }));
      } catch (err) {
        console.error('❌ [FEEDBACK] Error submitting feedback:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Update feedback (mark as reviewed/resolved)
  if (pathname.startsWith('/api/customer-feedback/') && req.method === 'PUT') {
    const feedbackId = pathname.split('/')[3];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const updates = JSON.parse(body);
        console.log('🔥 [FEEDBACK] Updating feedback:', feedbackId, updates);
        
        let feedback = await CustomerFeedback.findOne({ id: feedbackId });
        if (!feedback) {
          feedback = await CustomerFeedback.findById(feedbackId).catch(() => null);
        }
        
        if (!feedback) {
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'Feedback not found' }));
          return;
        }
        
        Object.assign(feedback, updates);
        if (updates.status === 'reviewed' || updates.status === 'resolved') {
          feedback.reviewedAt = new Date();
        }
        await feedback.save();
        
        console.log('✅ [FEEDBACK] Feedback updated in MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: feedback }));
      } catch (err) {
        console.error('❌ [FEEDBACK] Error updating feedback:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Delete feedback
  if (pathname.startsWith('/api/customer-feedback/') && req.method === 'DELETE') {
    const feedbackId = pathname.split('/')[3];
    try {
      console.log('🔥 [FEEDBACK] Deleting feedback:', feedbackId);
      
      let feedback = await CustomerFeedback.findOne({ id: feedbackId });
      if (!feedback) {
        feedback = await CustomerFeedback.findById(feedbackId).catch(() => null);
      }
      
      if (feedback) {
        await CustomerFeedback.deleteOne({ _id: feedback._id });
        console.log('✅ [FEEDBACK] Feedback deleted from MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, message: 'Feedback deleted' }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Feedback not found' }));
      }
    } catch (err) {
      console.error('❌ [FEEDBACK] Error deleting feedback:', err);
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Get feedback statistics
  if (pathname === '/api/customer-feedback/stats' && req.method === 'GET') {
    try {
      const stats = await CustomerFeedback.aggregate([
        {
          $group: {
            _id: null,
            averageRating: { $avg: '$rating' },
            totalFeedback: { $sum: 1 },
            avgFoodQuality: { $avg: '$foodQuality' },
            avgServiceQuality: { $avg: '$serviceQuality' },
            avgCleanliness: { $avg: '$cleanliness' }
          }
        }
      ]);
      
      const byCategory = await CustomerFeedback.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ]);
      
      res.writeHead(200);
      res.end(JSON.stringify({
        success: true,
        data: {
          ...stats[0],
          byCategory: byCategory
        }
      }));
    } catch (err) {
      console.error('❌ [FEEDBACK] Error fetching stats:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // ===== SHORT LINKS ENDPOINTS (URL OBFUSCATION) =====
  
  // Create short link
  if (pathname === '/api/short-links' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const linkData = JSON.parse(body);
        console.log('[SHORT LINK] Creating:', linkData.shortCode);
        
        const shortLink = new ShortLink(linkData);
        await shortLink.save();
        
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: shortLink }));
      } catch (err) {
        console.error('[SHORT LINK] Error:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }
  
  // Resolve short link
  if (pathname.startsWith('/api/short-links/') && req.method === 'GET') {
    const shortCode = pathname.split('/')[3];
    try {
      const shortLink = await ShortLink.findOne({ shortCode, expiresAt: { $gt: new Date() } });
      
      if (shortLink) {
        // Update access count
        shortLink.accessCount += 1;
        shortLink.lastAccessed = new Date();
        await shortLink.save();
        
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: shortLink }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Link not found or expired' }));
      }
    } catch (err) {
      console.error('[SHORT LINK] Error:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }
  
  // ===== LINK REDIRECTS ENDPOINTS (NUMERIC LINKS) =====
  
  // Create link redirect
  if (pathname === '/api/link-redirects' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const redirectData = JSON.parse(body);
        console.log('[LINK REDIRECT] Creating:', redirectData.linkId);
        
        const linkRedirect = new LinkRedirect(redirectData);
        await linkRedirect.save();
        
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: linkRedirect }));
      } catch (err) {
        console.error('[LINK REDIRECT] Error:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }
  
  // Resolve link redirect
  if (pathname.startsWith('/api/link-redirects/') && req.method === 'GET') {
    const linkId = pathname.split('/')[3];
    try {
      const linkRedirect = await LinkRedirect.findOne({ linkId, expiresAt: { $gt: new Date() } });
      
      if (linkRedirect) {
        // Update access count
        linkRedirect.accessCount += 1;
        linkRedirect.lastAccessed = new Date();
        await linkRedirect.save();
        
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: linkRedirect }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Link not found or expired' }));
      }
    } catch (err) {
      console.error('[LINK REDIRECT] Error:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // ===== SETTINGS ENDPOINTS =====
  
  // Get all settings or by category
  if (pathname === '/api/settings' && req.method === 'GET') {
    try {
      const { category } = parsedUrl.query;
      const filter = {};
      
      if (category) filter.category = category;
      
      const settings = await Settings.find(filter);
      console.log(`✅ [SETTINGS] Fetched ${settings.length} settings from MongoDB`);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: settings }));
    } catch (err) {
      console.error('❌ [SETTINGS] Error fetching settings:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Get specific setting by key
  if (pathname.match(/^\/api\/settings\/[^\/]+$/) && req.method === 'GET') {
    const key = pathname.split('/')[3];
    try {
      const setting = await Settings.findOne({ key });
      
      if (setting) {
        console.log(`✅ [SETTINGS] Fetched setting: ${key}`);
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: setting }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Setting not found' }));
      }
    } catch (err) {
      console.error('❌ [SETTINGS] Error fetching setting:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Create new setting
  if (pathname === '/api/settings' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const settingData = JSON.parse(body);
        console.log('🔥 [SETTINGS] Creating new setting:', settingData);
        
        const setting = new Settings(settingData);
        await setting.save();
        
        console.log('✅ [SETTINGS] Setting created in MongoDB:', setting._id);
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: setting }));
      } catch (err) {
        console.error('❌ [SETTINGS] Error creating setting:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Update setting by key
  if (pathname.match(/^\/api\/settings\/[^\/]+$/) && req.method === 'PUT') {
    const key = pathname.split('/')[3];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const updates = JSON.parse(body);
        console.log('🔥 [SETTINGS] Updating setting:', key, updates);
        
        const setting = await Settings.findOneAndUpdate(
          { key },
          { ...updates, updatedAt: new Date() },
          { new: true, upsert: true }
        );
        
        console.log('✅ [SETTINGS] Setting updated in MongoDB');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: setting }));
      } catch (err) {
        console.error('❌ [SETTINGS] Error updating setting:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // ===== NOTIFICATION ENDPOINTS =====
  
  // Get notifications for user
  if (pathname === '/api/notifications' && req.method === 'GET') {
    try {
      const { userId, userRole, status, type } = parsedUrl.query;
      const filter = {};
      
      if (userId) filter.userId = userId;
      if (userRole) filter.userRole = userRole;
      if (status) filter.status = status;
      if (type) filter.type = type;
      
      const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(100);
      console.log(`✅ [NOTIFICATIONS] Fetched ${notifications.length} general notifications from MongoDB`);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: notifications }));
    } catch (err) {
      console.error('❌ [NOTIFICATIONS] Error fetching notifications:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Create notification
  if (pathname === '/api/notifications' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const notificationData = JSON.parse(body);
        console.log('🔥 [NOTIFICATIONS] Creating new notification:', notificationData);
        
        const notification = new Notification(notificationData);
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

  // Mark notification as read
  if (pathname.match(/^\/api\/notifications\/[^\/]+\/read$/) && req.method === 'PUT') {
    const notificationId = pathname.split('/')[3];
    try {
      console.log('🔥 [NOTIFICATIONS] Marking notification as read:', notificationId);
      
      const notification = await Notification.findByIdAndUpdate(
        notificationId,
        { status: 'read', readAt: new Date() },
        { new: true }
      );
      
      if (notification) {
        console.log('✅ [NOTIFICATIONS] Notification marked as read');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: notification }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Notification not found' }));
      }
    } catch (err) {
      console.error('❌ [NOTIFICATIONS] Error marking as read:', err);
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Dismiss notification
  if (pathname.match(/^\/api\/notifications\/[^\/]+\/dismiss$/) && req.method === 'PUT') {
    const notificationId = pathname.split('/')[3];
    try {
      console.log('🔥 [NOTIFICATIONS] Dismissing notification:', notificationId);
      
      const notification = await Notification.findByIdAndUpdate(
        notificationId,
        { status: 'dismissed', dismissedAt: new Date() },
        { new: true }
      );
      
      if (notification) {
        console.log('✅ [NOTIFICATIONS] Notification dismissed');
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: notification }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Notification not found' }));
      }
    } catch (err) {
      console.error('❌ [NOTIFICATIONS] Error dismissing notification:', err);
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Delete notification
  if (pathname.startsWith('/api/notifications/') && req.method === 'DELETE') {
    const notificationId = pathname.split('/')[3];
    try {
      console.log('🔥 [NOTIFICATIONS] Deleting notification:', notificationId);
      
      const notification = await Notification.findByIdAndDelete(notificationId);
      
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
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Run aggregations in parallel for performance
      const [todayOrders, activeOrders, waiterCalls, todayRevenue, totalExpenses] = await Promise.all([
        Order.countDocuments({ createdAt: { $gte: today } }),
        Order.countDocuments({ status: { $in: ['pending', 'preparing', 'ready'] } }),
        WaiterCall.countDocuments({ status: 'pending' }),
        FinanceTransaction.aggregate([
          { $match: { type: 'income', date: { $gte: today }, status: 'completed' } },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]),
        Expense.aggregate([
          { $match: { status: 'approved', createdAt: { $gte: today } } },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ])
      ]);
      
      const activeTables = await Table.countDocuments({ status: { $in: ['occupied', 'call-pending'] } });
      const totalOrders = await Order.countDocuments();
      const pendingOrders = await Order.countDocuments({ status: 'pending' });
      
      res.writeHead(200);
      res.end(JSON.stringify({
        success: true,
        data: {
          todayRevenue: todayRevenue[0]?.total || 0,
          todayExpenses: totalExpenses[0]?.total || 0,
          todayOrders: todayOrders,
          totalOrders: totalOrders,
          pendingOrders: pendingOrders,
          completedOrders: totalOrders - pendingOrders,
          activeTables: activeTables,
          activeOrders: activeOrders,
          pendingWaiterCalls: waiterCalls
        }
      }));
    } catch (err) {
      console.error('❌ [DASHBOARD] Error fetching dashboard data:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Dashboard summary with analytics
  if (pathname === '/api/dashboard/summary' && req.method === 'GET') {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const [
        todayOrders,
        activeOrders,
        waiterCalls,
        todayRevenue,
        popularItems,
        ordersByStatus
      ] = await Promise.all([
        Order.countDocuments({ createdAt: { $gte: today } }),
        Order.countDocuments({ status: { $in: ['pending', 'preparing', 'ready'] } }),
        WaiterCall.countDocuments({ status: 'pending' }),
        FinanceTransaction.aggregate([
          { $match: { type: 'income', date: { $gte: today }, status: 'completed' } },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]),
        Order.aggregate([
          { $match: { createdAt: { $gte: today } } },
          { $unwind: '$items' },
          { $group: { _id: '$items.name', orderCount: { $sum: '$items.quantity' } } },
          { $sort: { orderCount: -1 } },
          { $limit: 5 }
        ]),
        Order.aggregate([
          { $group: { _id: '$status', count: { $sum: 1 } } }
        ])
      ]);
      
      const statusBreakdown = ordersByStatus.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {});
      
      res.writeHead(200);
      res.end(JSON.stringify({
        success: true,
        data: {
          todaySales: todayRevenue[0]?.total || 0,
          todayOrders: todayOrders,
          activeOrders: activeOrders,
          pendingWaiterCalls: waiterCalls,
          popularItems: popularItems,
          orderStatusBreakdown: statusBreakdown
        }
      }));
    } catch (err) {
      console.error('❌ [DASHBOARD] Error fetching summary:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Finance analytics endpoint
  if (pathname === '/api/finance/analytics' && req.method === 'GET') {
    try {
      const { period } = parsedUrl.query;
      const today = new Date();
      let startDate = new Date(today);
      
      if (period === 'week') {
        startDate.setDate(today.getDate() - 7);
      } else if (period === 'month') {
        startDate.setMonth(today.getMonth() - 1);
      } else {
        startDate.setHours(0, 0, 0, 0);
      }
      
      const [revenueData, expenseData, transactionCount] = await Promise.all([
        FinanceTransaction.aggregate([
          { $match: { type: 'income', date: { $gte: startDate }, status: 'completed' } },
          { $group: { 
            _id: null, 
            total: { $sum: '$amount' },
            totalVAT: { $sum: '$vatAmount' },
            count: { $sum: 1 }
          }}
        ]),
        Expense.aggregate([
          { $match: { status: 'approved', createdAt: { $gte: startDate } } },
          { $group: { 
            _id: null, 
            total: { $sum: '$amount' },
            count: { $sum: 1 }
          }}
        ]),
        FinanceTransaction.countDocuments({ date: { $gte: startDate } })
      ]);
      
      const revenue = revenueData[0]?.total || 0;
      const expenses = expenseData[0]?.total || 0;
      const vat = revenueData[0]?.totalVAT || 0;
      
      res.writeHead(200);
      res.end(JSON.stringify({
        success: true,
        data: {
          totalRevenue: revenue,
          totalExpenses: expenses,
          netProfit: revenue - expenses,
          totalVAT: vat,
          transactionCount: transactionCount,
          averageTransactionValue: transactionCount > 0 ? revenue / transactionCount : 0
        }
      }));
    } catch (err) {
      console.error('❌ [FINANCE] Error fetching analytics:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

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
        
        console.log(`[ADMIN] Order ${orderId} reassigned to ${kitchenId}`);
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

  // ===== ATTENDANCE API ENDPOINTS =====
  
  // Get all attendance records
  if (pathname === '/api/attendance' && req.method === 'GET') {
    try {
      const attendance = await Attendance.find().sort({ date: -1 });
      console.log('[ATTENDANCE] Retrieved', attendance.length, 'records');
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, data: attendance }));
    } catch (err) {
      console.error('[ATTENDANCE] Error fetching records:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Create attendance record (entrance time)
  if (pathname === '/api/attendance' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        console.log('[ATTENDANCE] Creating record:', data);
        
        const attendance = new Attendance({
          id: `attendance-${Date.now()}`,
          employeeId: data.employeeId,
          employeeName: data.employeeName,
          date: data.date,
          checkIn: data.checkIn,
          checkOut: data.checkOut,
          status: data.status || 'present',
          workHours: data.workHours || 0,
          overtimeHours: data.overtimeHours || 0,
          notes: data.notes || ''
        });
        
        await attendance.save();
        console.log('[ATTENDANCE] ✓ Record created:', attendance.id);
        res.writeHead(201);
        res.end(JSON.stringify({ success: true, data: attendance }));
      } catch (err) {
        console.error('[ATTENDANCE] Error creating record:', err);
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Update attendance record (exit time)
  if (pathname.startsWith('/api/attendance/') && req.method === 'PUT') {
    const recordId = pathname.split('/')[3];
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const updates = JSON.parse(body);
        console.log('[ATTENDANCE] Updating record:', recordId, updates);
        
        // Try both _id and custom id field
        let attendance = await Attendance.findById(recordId).catch(() => null);
        if (!attendance) {
          attendance = await Attendance.findOne({ id: recordId });
        }
        
        if (!attendance) {
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: 'Attendance record not found' }));
          return;
        }
        
        // Update fields
        if (updates.checkOut) attendance.checkOut = updates.checkOut;
        if (updates.workHours !== undefined) attendance.workHours = updates.workHours;
        if (updates.overtimeHours !== undefined) attendance.overtimeHours = updates.overtimeHours;
        if (updates.status) attendance.status = updates.status;
        if (updates.notes) attendance.notes = updates.notes;
        
        await attendance.save();
        console.log('[ATTENDANCE] ✓ Record updated:', recordId);
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: attendance }));
      } catch (err) {
        console.error('[ATTENDANCE] Error updating record:', err);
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
      // Try both _id and custom id field
      let attendance = await Attendance.findByIdAndDelete(recordId).catch(() => null);
      if (!attendance) {
        attendance = await Attendance.findOneAndDelete({ id: recordId });
      }
      
      if (attendance) {
        console.log('[ATTENDANCE] ✓ Record deleted:', recordId);
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, message: 'Attendance record deleted' }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ success: false, error: 'Attendance record not found' }));
      }
    } catch (err) {
      console.error('[ATTENDANCE] Error deleting record:', err);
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
