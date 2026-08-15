import { Router, Request, Response } from 'express';
import { query } from '../config/database';
import { asyncHandler } from '../middleware/errorHandler';
import { requireRole } from '../middleware/auth';
import { UserRole } from '../types';

const router = Router();

// Get dashboard overview
router.get(
  '/dashboard/overview',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Today's revenue
    const revenueResult = await query(
      `SELECT COALESCE(SUM(amount), 0) as total FROM payments
       WHERE status = 'approved' AND approved_at >= $1`,
      [today]
    );

    // Total asset
    const assetResult = await query(
      `SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'approved'`
    );

    // Today's orders
    const ordersResult = await query(
      `SELECT COUNT(*) as count FROM orders WHERE restaurant_id = $1 AND created_at >= $2`,
      [req.user!.restaurantId, today]
    );

    // Pending orders
    const pendingResult = await query(
      `SELECT COUNT(*) as count FROM orders WHERE restaurant_id = $1 AND status IN ('submitted', 'received', 'accepted', 'preparing')`,
      [req.user!.restaurantId]
    );

    // Completed orders
    const completedResult = await query(
      `SELECT COUNT(*) as count FROM orders WHERE restaurant_id = $1 AND status = 'completed' AND created_at >= $2`,
      [req.user!.restaurantId, today]
    );

    // Active tables
    const activeTablesResult = await query(
      `SELECT COUNT(*) as count FROM tables WHERE restaurant_id = $1 AND status != 'available'`,
      [req.user!.restaurantId]
    );

    res.json({
      success: true,
      data: {
        todayRevenue: revenueResult.rows[0].total,
        totalAsset: assetResult.rows[0].total,
        todayOrders: ordersResult.rows[0].count,
        pendingOrders: pendingResult.rows[0].count,
        completedOrders: completedResult.rows[0].count,
        activeTables: activeTablesResult.rows[0].count,
      },
      timestamp: new Date(),
    });
  })
);

// Get orders with analytics
router.get(
  '/orders/analytics',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Status breakdown
    const statusResult = await query(
      `SELECT status, COUNT(*) as count FROM orders
       WHERE restaurant_id = $1 GROUP BY status`,
      [req.user!.restaurantId]
    );

    // Average order value
    const avgResult = await query(
      `SELECT AVG(total) as average FROM orders WHERE restaurant_id = $1 AND created_at >= $2`,
      [req.user!.restaurantId, today]
    );

    // Most popular items
    const popularItems = await query(
      `SELECT mi.name, COUNT(oi.id) as order_count
       FROM order_items oi
       JOIN menu_items mi ON oi.menu_item_id = mi.id
       JOIN orders o ON oi.order_id = o.id
       WHERE o.restaurant_id = $1 AND o.created_at >= $2
       GROUP BY mi.id, mi.name ORDER BY order_count DESC LIMIT 10`,
      [req.user!.restaurantId, today]
    );

    res.json({
      success: true,
      data: {
        byStatus: statusResult.rows,
        averageOrderValue: avgResult.rows[0].average,
        mostPopularItems: popularItems.rows,
      },
      timestamp: new Date(),
    });
  })
);

// Get financial reports
router.get(
  '/reports/financial',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // By payment method
    const byMethod = await query(
      `SELECT method, COALESCE(SUM(amount), 0) as total FROM payments
       WHERE status = 'approved' AND approved_at >= $1 GROUP BY method`,
      [startOfMonth]
    );

    // Refunds
    const refunds = await query(
      `SELECT COALESCE(SUM(amount), 0) as total FROM payments
       WHERE status = 'refunded' AND approved_at >= $1`,
      [startOfMonth]
    );

    res.json({
      success: true,
      data: {
        byPaymentMethod: byMethod.rows,
        refunds: refunds.rows[0].total,
      },
      timestamp: new Date(),
    });
  })
);

export default router;
