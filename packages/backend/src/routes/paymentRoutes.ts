import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query, beginTransaction, commit, rollback } from '../config/database';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { requireRole } from '../middleware/auth';
import { UserRole, PaymentStatus } from '../types';
import AuditService from '../services/AuditService';
import { AuditAction } from '../types';

const router = Router();

// Get pending payments
router.get(
  '/pending',
  requireRole(UserRole.FINANCE),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await query(
      `SELECT p.*, o.order_number, o.table_id, t.table_number, o.total
       FROM payments p
       JOIN orders o ON p.order_id = o.id
       JOIN tables t ON o.table_id = t.id
       WHERE p.status = 'pending' ORDER BY p.created_at DESC`
    );

    res.json({
      success: true,
      data: result.rows,
      timestamp: new Date(),
    });
  })
);

// Create payment
router.post(
  '/',
  requireRole(UserRole.FINANCE, UserRole.WAITER, UserRole.HOST),
  asyncHandler(async (req: Request, res: Response) => {
    const { orderId, method, amount, reference, notes } = req.body;

    const paymentId = uuidv4();

    const result = await query(
      `INSERT INTO payments (id, order_id, amount, method, status, reference, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [paymentId, orderId, amount, method, 'pending', reference, notes]
    );

    // Update order status
    await query(
      'UPDATE orders SET status = $1 WHERE id = $2',
      ['payment_pending', orderId]
    );

    // Audit log
    await AuditService.logAction(
      req.user!.userId,
      AuditAction.CREATE,
      'payments',
      paymentId,
      { amount, method }
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

// Approve payment
router.post(
  '/:paymentId/approve',
  requireRole(UserRole.FINANCE),
  asyncHandler(async (req: Request, res: Response) => {
    const { paymentId } = req.params;
    const client = await beginTransaction();

    try {
      // Update payment
      const paymentResult = await client.query(
        `UPDATE payments SET status = $1, approved_by = $2, approved_at = NOW(), updated_at = NOW()
         WHERE id = $3 RETURNING *`,
        [PaymentStatus.APPROVED, req.user!.userId, paymentId]
      );

      if (paymentResult.rows.length === 0) {
        throw new AppError('PAYMENT_NOT_FOUND', 404, 'Payment not found');
      }

      const payment = paymentResult.rows[0];

      // Create transaction record
      await client.query(
        `INSERT INTO payment_transactions (id, payment_id, type, amount, status, processed_at)
         VALUES ($1, $2, $3, $4, $5, NOW())`,
        [uuidv4(), paymentId, 'charge', payment.amount, PaymentStatus.APPROVED]
      );

      // Update order status
      const orderResult = await client.query(
        'UPDATE orders SET status = $1 WHERE id = $2 RETURNING *',
        ['completed', payment.order_id]
      );

      // Audit log
      await AuditService.logAction(
        req.user!.userId,
        AuditAction.APPROVE,
        'payments',
        paymentId,
        { amount: payment.amount },
        { client }
      );

      await commit(client);

      // Emit socket event
      const io = req.app.get('io');
      io.to(`restaurant-${req.user!.restaurantId}`).emit('payment_approved', {
        paymentId,
        orderId: payment.order_id,
        amount: payment.amount,
        timestamp: new Date(),
      });

      res.json({
        success: true,
        data: payment,
        timestamp: new Date(),
      });
    } catch (error) {
      await rollback(client);
      throw error;
    }
  })
);

// Reject payment
router.post(
  '/:paymentId/reject',
  requireRole(UserRole.FINANCE),
  asyncHandler(async (req: Request, res: Response) => {
    const { paymentId } = req.params;
    const { reason } = req.body;

    const result = await query(
      `UPDATE payments SET status = $1, notes = $2, updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [PaymentStatus.REJECTED, reason, paymentId]
    );

    if (result.rows.length === 0) {
      throw new AppError('PAYMENT_NOT_FOUND', 404, 'Payment not found');
    }

    const payment = result.rows[0];

    // Update order status back to payment_pending
    await query(
      'UPDATE orders SET status = $1 WHERE id = $2',
      ['payment_pending', payment.order_id]
    );

    // Audit log
    await AuditService.logAction(
      req.user!.userId,
      AuditAction.REJECT,
      'payments',
      paymentId,
      { reason }
    );

    res.json({
      success: true,
      data: payment,
      timestamp: new Date(),
    });
  })
);

// Get total asset (Finance/Admin)
router.get(
  '/analytics/total-asset',
  requireRole(UserRole.FINANCE, UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()));
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const todayResult = await query(
      `SELECT SUM(amount) as total FROM payments WHERE status = 'approved' AND approved_at >= $1`,
      [startOfToday]
    );

    const weekResult = await query(
      `SELECT SUM(amount) as total FROM payments WHERE status = 'approved' AND approved_at >= $1`,
      [startOfWeek]
    );

    const monthResult = await query(
      `SELECT SUM(amount) as total FROM payments WHERE status = 'approved' AND approved_at >= $1`,
      [startOfMonth]
    );

    const allTimeResult = await query(
      `SELECT SUM(amount) as total FROM payments WHERE status = 'approved'`
    );

    res.json({
      success: true,
      data: {
        today: todayResult.rows[0].total || 0,
        week: weekResult.rows[0].total || 0,
        month: monthResult.rows[0].total || 0,
        allTime: allTimeResult.rows[0].total || 0,
      },
      timestamp: new Date(),
    });
  })
);

export default router;
