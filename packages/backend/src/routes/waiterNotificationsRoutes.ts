import express, { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../middleware/errorHandler';

const router = express.Router();

// In-memory store for waiter notifications (ready orders)
let waiterNotifications: any[] = [];
let notificationIdCounter = 1;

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
  console.log('[WAITER-NOTIFICATIONS] 📊 Total notifications in memory:', waiterNotifications.length);
  
  let notifications = [...waiterNotifications];
  
  // Filter by status if provided
  if (status) {
    notifications = notifications.filter(n => n.status === status);
  }
  
  console.log('[WAITER-NOTIFICATIONS] GET - Returning', notifications.length, 'notifications', status ? `(status: ${status})` : '');
  console.log('[WAITER-NOTIFICATIONS] 📋 Notifications:', notifications.map(n => ({ id: n.id, orderId: n.orderId, orderNumber: n.orderNumber, waiterId: n.waiterId })));
  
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
  const existingNotification = waiterNotifications.find(n => n.orderId === orderId);
  if (existingNotification) {
    console.log('[WAITER-NOTIFICATIONS] ⚠️ Notification already exists for order:', orderId);
    return res.json({
      success: true,
      data: existingNotification,
      message: 'Notification already exists',
    });
  }
  
  const newNotification = {
    _id: `notif-${notificationIdCounter++}`,
    id: `notif-${Date.now()}`,
    orderId,
    orderNumber,
    tableNumber,
    waiterId,
    tableId,
    items: items || [],
    status: 'pending', // pending = not acknowledged, accepted = waiter saw it
    createdAt: new Date(),
    timestamp: new Date().toISOString(),
  };
  
  waiterNotifications.push(newNotification);
  
  console.log('[WAITER-NOTIFICATIONS] ✅ Notification created:', newNotification._id);
  console.log('[WAITER-NOTIFICATIONS] 📊 Total notifications now:', waiterNotifications.length);
  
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
  
  const notificationIndex = waiterNotifications.findIndex(n => n._id === id || n.id === id);
  
  if (notificationIndex === -1) {
    return res.status(404).json({
      success: false,
      error: 'Notification not found',
    });
  }
  
  waiterNotifications[notificationIndex] = {
    ...waiterNotifications[notificationIndex],
    status: status || waiterNotifications[notificationIndex].status,
    acknowledgedAt: status === 'accepted' ? new Date() : waiterNotifications[notificationIndex].acknowledgedAt,
    updatedAt: new Date(),
  };
  
  console.log('[WAITER-NOTIFICATIONS] ✅ Notification updated:', waiterNotifications[notificationIndex]._id);
  
  res.json({
    success: true,
    data: waiterNotifications[notificationIndex],
  });
}));

/**
 * DELETE /api/waiter-notifications/:id
 * Delete a notification (waiter dismissed it)
 */
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  console.log('[WAITER-NOTIFICATIONS] DELETE - Remove notification:', id);
  
  const initialLength = waiterNotifications.length;
  waiterNotifications = waiterNotifications.filter(n => n._id !== id && n.id !== id);
  
  if (waiterNotifications.length === initialLength) {
    return res.status(404).json({
      success: false,
      error: 'Notification not found',
    });
  }
  
  console.log('[WAITER-NOTIFICATIONS] ✅ Notification deleted. Remaining:', waiterNotifications.length);
  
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
    const existingNotification = waiterNotifications.find(n => n.orderId === (order.id || order._id));
    if (existingNotification) {
      continue;
    }
    
    const newNotification = {
      _id: `notif-${notificationIdCounter++}`,
      id: `notif-${Date.now()}-${notificationIdCounter}`,
      orderId: order.id || order._id,
      orderNumber: order.orderNumber,
      tableNumber: order.tableNumber,
      waiterId: order.createdBy || order.waiterId,
      tableId: order.tableId,
      items: order.items || [],
      status: 'pending',
      createdAt: new Date(),
      timestamp: new Date().toISOString(),
    };
    
    waiterNotifications.push(newNotification);
    created.push(newNotification);
  }
  
  console.log('[WAITER-NOTIFICATIONS] ✅ Bulk created', created.length, 'notifications');
  
  res.json({
    success: true,
    data: created,
    count: created.length,
  });
}));

export default router;
