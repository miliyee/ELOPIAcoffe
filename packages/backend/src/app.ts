import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { Server as SocketIOServer } from 'socket.io';
import http from 'http';

import { errorHandler, asyncHandler } from './middleware/errorHandler';
import { authMiddleware } from './middleware/auth';

dotenv.config();

const app: Application = express();
const server = http.createServer(app);

// Socket.IO setup
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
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
    timestamp: new Date(),
    environment: process.env.NODE_ENV,
  });
});

// API Routes
app.use('/api/auth', require('./routes/authRoutes').default);
app.use('/api/users', authMiddleware, require('./routes/userRoutes').default);
app.use('/api/tables', authMiddleware, require('./routes/tableRoutes').default);
app.use('/api/menu', authMiddleware, require('./routes/menuRoutes').default);
app.use('/api/orders', authMiddleware, require('./routes/orderRoutes').default);
app.use('/api/kitchen', authMiddleware, require('./routes/kitchenRoutes').default);
app.use('/api/payments', authMiddleware, require('./routes/paymentRoutes').default);
app.use('/api/feedback', require('./routes/feedbackRoutes').default);
app.use('/api/notifications', authMiddleware, require('./routes/notificationRoutes').default);
app.use('/api/admin', authMiddleware, require('./routes/adminRoutes').default);
app.use('/api/audit', authMiddleware, require('./routes/auditRoutes').default);

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('New socket connection:', socket.id);

  socket.on('join_restaurant', (data) => {
    const { restaurantId, userId } = data;
    socket.join(`restaurant-${restaurantId}`);
    socket.join(`user-${userId}`);
    console.log(`User ${userId} joined restaurant ${restaurantId}`);
  });

  socket.on('join_table', (data) => {
    const { tableId } = data;
    socket.join(`table-${tableId}`);
  });

  socket.on('join_kitchen', (data) => {
    const { branchId } = data;
    socket.join(`kitchen-${branchId}`);
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
  });
});

// Make io available to routes
app.set('io', io);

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

server.listen(PORT, HOST, () => {
  console.log(`\n🍽️  Restaurant Management System`);
  console.log(`✓ Server running on http://${HOST}:${PORT}`);
  console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`✓ Socket.IO enabled\n`);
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
