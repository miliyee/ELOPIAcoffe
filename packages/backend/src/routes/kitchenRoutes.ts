import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/database';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { requireRole } from '../middleware/auth';
import { UserRole, KitchenTicketStatus } from '../types';
import AuditService from '../services/AuditService';
import { AuditAction } from '../types';

const router = Router();

// Get all kitchen tickets for branch
router.get(
  '/tickets/branch/:branchId',
  requireRole(UserRole.KITCHEN),
  asyncHandler(async (req: Request, res: Response) => {
    const { branchId } = req.params;

    const result = await query(
      `SELECT kt.*, o.order_number, o.table_id, t.table_number, oi.menu_item_id, mi.name as item_name,
              oi.quantity, oi.special_instructions
       FROM kitchen_tickets kt
       JOIN orders o ON kt.order_id = o.id
       JOIN tables t ON o.table_id = t.id
       JOIN order_items oi ON o.id = oi.order_id
       JOIN menu_items mi ON oi.menu_item_id = mi.id
       WHERE o.branch_id = $1 AND kt.status NOT IN ('completed', 'cancelled')
       ORDER BY kt.received_at DESC`,
      [branchId]
    );

    res.json({
      success: true,
      data: result.rows,
      timestamp: new Date(),
    });
  })
);

// Accept kitchen ticket
router.post(
  '/tickets/:ticketId/accept',
  requireRole(UserRole.KITCHEN),
  asyncHandler(async (req: Request, res: Response) => {
    const { ticketId } = req.params;

    const result = await query(
      `UPDATE kitchen_tickets SET status = $1, accepted_at = NOW(), updated_at = NOW()
       WHERE id = $2 RETURNING *`,
      [KitchenTicketStatus.ACCEPTED, ticketId]
    );

    if (result.rows.length === 0) {
      throw new AppError('TICKET_NOT_FOUND', 404, 'Kitchen ticket not found');
    }

    const ticket = result.rows[0];

    // Update order status
    await query(
      'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2',
      ['accepted', ticket.order_id]
    );

    // Audit log
    await AuditService.logAction(
      req.user!.userId,
      AuditAction.APPROVE,
      'kitchen_tickets',
      ticketId
    );

    res.json({
      success: true,
      data: ticket,
      timestamp: new Date(),
    });
  })
);

// Start preparing
router.post(
  '/tickets/:ticketId/start',
  requireRole(UserRole.KITCHEN),
  asyncHandler(async (req: Request, res: Response) => {
    const { ticketId } = req.params;
    const { estimatedMinutes } = req.body;

    const estimatedTime = new Date(Date.now() + estimatedMinutes * 60000);

    const result = await query(
      `UPDATE kitchen_tickets SET status = $1, started_at = NOW(),
       estimated_completion_time = $2, updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [KitchenTicketStatus.PREPARING, estimatedTime, ticketId]
    );

    if (result.rows.length === 0) {
      throw new AppError('TICKET_NOT_FOUND', 404, 'Kitchen ticket not found');
    }

    const ticket = result.rows[0];

    // Update order status
    await query(
      'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2',
      ['preparing', ticket.order_id]
    );

    res.json({
      success: true,
      data: ticket,
      timestamp: new Date(),
    });
  })
);

// Mark order complete
router.post(
  '/tickets/:ticketId/complete',
  requireRole(UserRole.KITCHEN),
  asyncHandler(async (req: Request, res: Response) => {
    const { ticketId } = req.params;

    const ticketResult = await query(
      `UPDATE kitchen_tickets SET status = $1, completed_at = NOW(), updated_at = NOW()
       WHERE id = $2 RETURNING *`,
      [KitchenTicketStatus.READY, ticketId]
    );

    if (ticketResult.rows.length === 0) {
      throw new AppError('TICKET_NOT_FOUND', 404, 'Kitchen ticket not found');
    }

    const ticket = ticketResult.rows[0];

    // Update order status
    const orderResult = await query(
      'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      ['ready', ticket.order_id]
    );

    // Emit socket event to waiter
    const io = req.app.get('io');
    const order = orderResult.rows[0];
    io.to(`table-${order.table_id}`).emit('order_ready', {
      orderId: order.id,
      orderNumber: order.order_number,
      timestamp: new Date(),
    });

    // Audit log
    await AuditService.logAction(
      req.user!.userId,
      AuditAction.COMPLETE,
      'kitchen_tickets',
      ticketId
    );

    res.json({
      success: true,
      data: ticket,
      timestamp: new Date(),
    });
  })
);

export default router;
