import express, { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../middleware/errorHandler';
import WaiterNotification from '../models/WaiterNotification';

const router = express.Router();

// Rate limiter - Allow 120 requests per minute (2 per second for aggressive polling)
const notificationsLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 120, // 120 requests per minute
  message: {
    success: false,
    error: 'Too many requests. Please slow down polling.',
    code: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

router.use('/', notificationsLimiter);

/**
 * GET /api/waiter-notifications
 * Get all ready order notifications
 * Query params: ?status=pending (filter by status)
 */
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const { status } = req.query;
  
  console.log('[WAITER-NOTIFICATIONS] 🔥 GET request received, status filter:', status);
  
  // Build query filter
  const filter: any = {};
  if (status) {
    filter.status = status;
  }
  
  // Fetch from MongoDB
  const notifications = await WaiterNotification.find(filter)
    .sort({ createdAt: -1 }) // Newest first
    .lean();
  
  console.log('[WAITER-NOTIFICATIONS] 📊 Found', notifications.length, 'notifications in MongoDB');
  console.log('[WAITER-NOTIFICATIONS] GET - Returning', notifications.length, 'notifications', status ? `(status: ${status})` : '');
  console.log('[WAITER-NOTIFICATIONS] 📋 Notifications:', notifications.map(n => ({ 
    id: n._id, 
    orderId: n.orderId, 
    orderNumber: n.orderNumber, 
    waiterId: n.waiterId,
    status: n.status
  })));
  
  res.json({
    success: true,
    data: notifications,
  });
}));

/**
 * POST /api/waiter-notifications
 * Create a new ready order notification
 * Body: { orderId, orderNumber, tableNumber, waiterId, tableId }
 */
router.post('/', asyncHandler(async (req: Request, res: Response) => {
  const { orderId, orderNumber, tableNumber, waiterId, tableId, items } = req.body;
  
  console.log('[WAITER-NOTIFICATIONS] 🔥🔥🔥 POST - Creating NEW notification:', { orderId, orderNumber, tableNumber, waiterId });
  
  // Check if notification already exists for this order
  const existingNotification = await WaiterNotification.findOne({ orderId });
  if (existingNotification) {
    console.log('[WAITER-NOTIFICATIONS] ⚠️ Notification already exists for order:', orderId);
    return res.json({
      success: true,
      data: existingNotification,
      message: 'Notification already exists',
    });
  }
  
  // Create new notification in MongoDB
  const newNotification = await WaiterNotification.create({
    orderId,
    orderNumber,
    tableNumber,
    waiterId,
    tableId,
    items: items || [],
    status: 'pending', // pending = not acknowledged
  });
  
  console.log('[WAITER-NOTIFICATIONS] ✅ Notification created in MongoDB:', newNotification._id);
  
  // Count total notifications
  const totalCount = await WaiterNotification.countDocuments();
  console.log('[WAITER-NOTIFICATIONS] 📊 Total notifications in MongoDB:', totalCount);
  
  res.status(201).json({
    success: true,
    data: newNotification,
  });
}));

/**
 * PUT /api/waiter-notifications/:id
 * Update notification status (e.g., waiter acknowledged)
 */
router.put('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;
  
  console.log('[WAITER-NOTIFICATIONS] PUT - Update notification:', id, { status });
  
  // Update in MongoDB
  const updatedNotification = await WaiterNotification.findByIdAndUpdate(
    id,
    {
      status: status || 'pending',
      ...(status === 'accepted' && { acknowledgedAt: new Date() }),
    },
    { new: true } // Return updated document
  );
  
  if (!updatedNotification) {
    return res.status(404).json({
      success: false,
      error: 'Notification not found',
    });
  }
  
  console.log('[WAITER-NOTIFICATIONS] ✅ Notification updated in MongoDB:', updatedNotification._id);
  
  res.json({
    success: true,
    data: updatedNotification,
  });
}));

/**
 * DELETE /api/waiter-notifications/:id
 * Delete a notification (waiter dismissed it)
 */
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  console.log('[WAITER-NOTIFICATIONS] DELETE - Remove notification:', id);
  
  // Delete from MongoDB
  const deletedNotification = await WaiterNotification.findByIdAndDelete(id);
  
  if (!deletedNotification) {
    return res.status(404).json({
      success: false,
      error: 'Notification not found',
    });
  }
  
  const remainingCount = await WaiterNotification.countDocuments();
  console.log('[WAITER-NOTIFICATIONS] ✅ Notification deleted from MongoDB. Remaining:', remainingCount);
  
  res.json({
    success: true,
    message: 'Notification deleted successfully',
  });
}));

/**
 * POST /api/waiter-notifications/bulk-create
 * Create notifications from ready orders (called by kitchen when marking ready)
 */
router.post('/bulk-create', asyncHandler(async (req: Request, res: Response) => {
  const { orders } = req.body;
  
  if (!orders || !Array.isArray(orders)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid request: orders array required',
    });
  }
  
  console.log('[WAITER-NOTIFICATIONS] BULK-CREATE - Processing', orders.length, 'orders');
  
  const created: any[] = [];
  
  for (const order of orders) {
    // Check if notification already exists
    const existingNotification = await WaiterNotification.findOne({ orderId: order.id || order._id });
    if (existingNotification) {
      continue;
    }
    
    // Create new notification in MongoDB
    const newNotification = await WaiterNotification.create({
      orderId: order.id || order._id,
      orderNumber: order.orderNumber,
      tableNumber: order.tableNumber,
      waiterId: order.createdBy || order.waiterId,
      tableId: order.tableId,
      items: order.items || [],
      status: 'pending',
    });
    
    created.push(newNotification);
  }
  
  console.log('[WAITER-NOTIFICATIONS] ✅ Bulk created', created.length, 'notifications in MongoDB');
  
  res.json({
    success: true,
    data: created,
    count: created.length,
  });
}));

export default router;
