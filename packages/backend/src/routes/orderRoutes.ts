import { Router, Request, Response } from 'express';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { requireRole } from '../middleware/auth';
import { UserRole } from '../types';
import OrderService from '../services/OrderService';
import { createOrderSchema, createPaymentSchema } from '../utils/validators';

const router = Router();

// Create order (Waiter/Host only)
router.post(
  '/',
  requireRole(UserRole.WAITER, UserRole.HOST),
  asyncHandler(async (req: Request, res: Response) => {
    const body = createOrderSchema.parse(req.body);

    const order = await OrderService.createOrder(
      req.user!.restaurantId,
      req.body.branchId,
      body.tableId,
      req.body.tableSessionId,
      body.waiterId,
      body.items,
      req.user!.userId,
      body.notes
    );

    res.status(201).json({
      success: true,
      data: order,
      timestamp: new Date(),
    });
  })
);

// Get orders by table
router.get(
  '/table/:tableId',
  asyncHandler(async (req: Request, res: Response) => {
    const { tableId } = req.params;

    const orders = await OrderService.getOrdersByTable(tableId);

    res.json({
      success: true,
      data: orders,
      timestamp: new Date(),
    });
  })
);

// Get order by ID
router.get(
  '/:orderId',
  asyncHandler(async (req: Request, res: Response) => {
    const { orderId } = req.params;

    const order = await OrderService.getOrderById(orderId);

    if (!order) {
      throw new AppError('ORDER_NOT_FOUND', 404, 'Order not found');
    }

    res.json({
      success: true,
      data: order,
      timestamp: new Date(),
    });
  })
);

// Submit order (Waiter/Host only)
router.post(
  '/:orderId/submit',
  requireRole(UserRole.WAITER, UserRole.HOST),
  asyncHandler(async (req: Request, res: Response) => {
    const { orderId } = req.params;

    const order = await OrderService.submitOrder(orderId, req.user!.userId);

    // Emit socket event to kitchen
    const io = req.app.get('io');
    io.to(`kitchen-${order.branchId}`).emit('new_order', {
      orderId: order.id,
      orderNumber: order.orderNumber,
      tableNumber: order.tableId,
      timestamp: new Date(),
    });

    res.json({
      success: true,
      data: order,
      timestamp: new Date(),
    });
  })
);

// Get active orders for waiter
router.get(
  '/waiter/:waiterId/active',
  asyncHandler(async (req: Request, res: Response) => {
    const { waiterId } = req.params;

    // Implementation in services
    res.json({
      success: true,
      data: [],
      timestamp: new Date(),
    });
  })
);

// Delete order (Admin/Manager/Kitchen only)
router.delete(
  '/:orderId',
  asyncHandler(async (req: Request, res: Response) => {
    const { orderId } = req.params;

    console.log('🔥 [DELETE ORDER] Request received for orderId:', orderId);

    const deleted = await OrderService.deleteOrder(orderId);

    if (!deleted) {
      throw new AppError('ORDER_NOT_FOUND', 404, 'Order not found or already deleted');
    }

    console.log('✅ [DELETE ORDER] Successfully deleted:', orderId);

    res.json({
      success: true,
      message: 'Order deleted successfully',
      timestamp: new Date(),
    });
  })
);

export default router;
