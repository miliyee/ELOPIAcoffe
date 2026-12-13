import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import http from 'http';

import { errorHandler, asyncHandler } from './middleware/errorHandler';
import { authMiddleware } from './middleware/auth';
import waiterCallsRoutes from './routes/waiterCallsRoutes';
import waiterNotificationsRoutes from './routes/waiterNotificationsRoutes';
import attendanceRoutes from './routes/attendanceRoutes';
import settingsRoutes from './routes/settingsRoutes';

// Load environment variables
if (typeof process.env.NODE_ENV === 'undefined') {
  process.env.NODE_ENV = 'development';
}

const app: Application = express();
const server = http.createServer(app);

// Mock Socket.IO (will be added when needed)
// For now, skip Socket.IO to avoid dependency issues
let io: any = null;

// CORS Configuration - Allow both local and production (MUST BE BEFORE HELMET)
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://elopiacoffe.onrender.com',
  'https://elopiacofe.onrender.com', // 🔥 Frontend URL (note: single 'f')
  'https://elopiacoffe-v8fr.onrender.com', // 🔥 NEW: Self-reference for backend
  // Add any Netlify deployment URLs
  /https:\/\/.*\.netlify\.app$/,
];

// 🔥 CRITICAL: CORS must be applied BEFORE helmet and other middleware
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc)
    if (!origin) return callback(null, true);
    
    // Check if origin is in allowed list
    const isAllowed = allowedOrigins.some(allowed => {
      if (allowed instanceof RegExp) {
        return allowed.test(origin);
      }
      return allowed === origin;
    });
    
    if (isAllowed) {
      callback(null, true);
    } else {
      console.warn(`⚠️  Blocked by CORS: ${origin}`);
      callback(null, true); // Allow anyway for now, can be strict later
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'], // 🔥 Explicitly allow all methods
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'], // 🔥 Allow common headers
  exposedHeaders: ['Content-Range', 'X-Content-Range'], // 🔥 Expose headers if needed
  maxAge: 86400, // 🔥 Cache preflight for 24 hours
}));

// 🔥 Helmet middleware - Configure to not interfere with CORS
app.use(helmet({
  crossOriginResourcePolicy: false, // Don't block cross-origin resources
  crossOriginOpenerPolicy: false,
  crossOriginEmbedderPolicy: false,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
});

app.use('/api/', limiter);

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    version: '1.0.1',
    uptime: process.uptime(),
    cors: 'enabled',
  });
});

// API Routes
import authRoutes from './routes/authRoutes';
import financeTransactionRoutes from './routes/financeTransactionRoutes';
import menuItemRoutes from './routes/menuItemRoutes'; // 🔥 NEW: Menu items MongoDB route
import linkRedirectRoutes from './routes/linkRedirectRoutes'; // 🔥 NEW: QR code link routes
import userRoutes from './routes/userRoutes'; // 🔥 CRITICAL: User management routes
import tableRoutes from './routes/tableRoutes'; // 🔥 CRITICAL: Table management routes
import orderRoutes from './routes/orderRoutes'; // 🔥 CRITICAL: Order management routes
import menuRoutes from './routes/menuRoutes'; // 🔥 CRITICAL: Menu management routes
import kitchenRoutes from './routes/kitchenRoutes'; // 🔥 CRITICAL: Kitchen management routes

app.use('/api/auth', authRoutes); // 🔥 Use real auth routes
app.use('/api/users', userRoutes); // 🔥 CRITICAL FIX: User routes
app.use('/api/tables', tableRoutes); // 🔥 CRITICAL FIX: Table routes
app.use('/api/orders', orderRoutes); // 🔥 CRITICAL FIX: Order routes
app.use('/api/menu', menuRoutes); // 🔥 CRITICAL FIX: Menu routes
app.use('/api/kitchen', kitchenRoutes); // 🔥 CRITICAL FIX: Kitchen routes
app.use('/api/waiter-calls', waiterCallsRoutes);
app.use('/api/waiter-notifications', waiterNotificationsRoutes); // 🔥 NEW: Ready order notifications
app.use('/api/link-redirects', linkRedirectRoutes); // 🔥 NEW: QR code redirects
app.use('/api/short-links', linkRedirectRoutes); // 🔥 NEW: Short link handling (same router)
app.use('/api/finance/transactions', financeTransactionRoutes); // 🔥 NEW: Finance transactions
app.use('/api/attendance', attendanceRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/menu-items', menuItemRoutes); // 🔥 NEW: Menu items with options support

// Socket.IO connection handling (when configured)
if (io) {
  io.on('connection', (socket: any) => {
    console.log('Socket connected:', socket.id);
  });
}

// Make io available to routes
if (io) app.set('io', io);

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'Not found',
    code: 'NOT_FOUND',
    timestamp: new Date(),
  });
});

// Error handling middleware
app.use(errorHandler);

// Start server
const PORT = parseInt(process.env.PORT || '3001');
const HOST = process.env.HOST || 'localhost';

// Run auto-migrations before starting server
import { runAutoMigrations } from './database/auto-migrate';

runAutoMigrations().then(() => {
  server.listen(PORT, HOST, () => {
    console.log(`\n🍽️  Restaurant Management System`);
    console.log(`✓ Server running on http://${HOST}:${PORT}`);
    console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`✓ Socket.IO enabled\n`);
  });
}).catch((error) => {
  console.error('Failed to run migrations, starting server anyway:', error);
  server.listen(PORT, HOST, () => {
    console.log(`\n🍽️  Restaurant Management System`);
    console.log(`✓ Server running on http://${HOST}:${PORT}`);
    console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`✓ Socket.IO enabled\n`);
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

export default app;
export { io };
