import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import QRCode from 'qrcode';
import { query } from '../config/database';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { requireRole } from '../middleware/auth';
import { UserRole, TableStatus } from '../types';
import AuditService from '../services/AuditService';
import { AuditAction } from '../types';

const router = Router();

// Get all tables for a branch
router.get(
  '/branch/:branchId',
  asyncHandler(async (req: Request, res: Response) => {
    const { branchId } = req.params;

    const result = await query(
      `SELECT t.*, u.first_name as waiter_name FROM tables t
       LEFT JOIN users u ON t.assigned_waiter_id = u.id
       WHERE t.branch_id = $1 ORDER BY t.table_number`,
      [branchId]
    );

    res.json({
      success: true,
      data: result.rows,
      timestamp: new Date(),
    });
  })
);

// Get table by ID
router.get(
  '/:tableId',
  asyncHandler(async (req: Request, res: Response) => {
    const { tableId } = req.params;

    const result = await query(
      `SELECT t.*, u.first_name as waiter_name FROM tables t
       LEFT JOIN users u ON t.assigned_waiter_id = u.id
       WHERE t.id = $1`,
      [tableId]
    );

    if (result.rows.length === 0) {
      throw new AppError('TABLE_NOT_FOUND', 404, 'Table not found');
    }

    res.json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

// Get table by QR code
router.get(
  '/qr/:code',
  asyncHandler(async (req: Request, res: Response) => {
    const { code } = req.params;

    const qrResult = await query(
      'SELECT * FROM qr_codes WHERE code = $1 AND is_active = true',
      [code]
    );

    if (qrResult.rows.length === 0) {
      throw new AppError('QR_CODE_NOT_FOUND', 404, 'Invalid or inactive QR code');
    }

    const qrCode = qrResult.rows[0];

    const tableResult = await query(
      `SELECT t.*, u.first_name as waiter_name FROM tables t
       LEFT JOIN users u ON t.assigned_waiter_id = u.id
       WHERE t.id = $1`,
      [qrCode.table_id]
    );

    if (tableResult.rows.length === 0) {
      throw new AppError('TABLE_NOT_FOUND', 404, 'Table not found');
    }

    const table = tableResult.rows[0];

    // Create or get current session
    const sessionResult = await query(
      'SELECT * FROM table_sessions WHERE table_id = $1 AND end_time IS NULL',
      [table.id]
    );

    let session;
    if (sessionResult.rows.length === 0) {
      const sessionId = uuidv4();
      await query(
        'INSERT INTO table_sessions (id, table_id, start_time) VALUES ($1, $2, NOW())',
        [sessionId, table.id]
      );
      session = { id: sessionId };
    } else {
      session = sessionResult.rows[0];
    }

    res.json({
      success: true,
      data: {
        table,
        session,
      },
      timestamp: new Date(),
    });
  })
);

// Create table (Admin only)
router.post(
  '/',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const { branchId, tableNumber, capacity } = req.body;

    const tableId = uuidv4();

    const result = await query(
      `INSERT INTO tables (id, restaurant_id, branch_id, table_number, capacity, status)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [tableId, req.user!.restaurantId, branchId, tableNumber, capacity || 4, TableStatus.AVAILABLE]
    );

    const table = result.rows[0];

    // Generate QR code
    const qrId = uuidv4();
    const qrCodeUrl = `/table/${tableNumber}`;
    const qrCodeData = await QRCode.toDataURL(qrCodeUrl);

    await query(
      'INSERT INTO qr_codes (id, table_id, code, url, is_active) VALUES ($1, $2, $3, $4, $5)',
      [qrId, tableId, tableNumber, qrCodeData, true]
    );

    // Audit log
    await AuditService.logAction(
      req.user!.userId,
      AuditAction.CREATE,
      'tables',
      tableId,
      { tableNumber, capacity }
    );

    res.status(201).json({
      success: true,
      data: table,
      timestamp: new Date(),
    });
  })
);

// Update table (Admin/Host)
router.put(
  '/:tableId',
  requireRole(UserRole.ADMIN, UserRole.HOST),
  asyncHandler(async (req: Request, res: Response) => {
    const { tableId } = req.params;
    const { tableNumber, capacity, status, assignedWaiterId } = req.body;

    const updates: string[] = [];
    const params: any[] = [];
    let paramCount = 1;

    if (tableNumber !== undefined) {
      updates.push(`table_number = $${paramCount++}`);
      params.push(tableNumber);
    }
    if (capacity !== undefined) {
      updates.push(`capacity = $${paramCount++}`);
      params.push(capacity);
    }
    if (status !== undefined) {
      updates.push(`status = $${paramCount++}`);
      params.push(status);
    }
    if (assignedWaiterId !== undefined) {
      updates.push(`assigned_waiter_id = $${paramCount++}`);
      params.push(assignedWaiterId);
    }

    updates.push('updated_at = NOW()');
    params.push(tableId);

    const result = await query(
      `UPDATE tables SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      throw new AppError('TABLE_NOT_FOUND', 404, 'Table not found');
    }

    // Audit log
    await AuditService.logAction(req.user!.userId, AuditAction.UPDATE, 'tables', tableId, {
      changes: req.body,
    });

    res.json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

// Delete table (Admin only)
router.delete(
  '/:tableId',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const { tableId } = req.params;

    // Soft delete by deactivating QR codes
    await query('UPDATE qr_codes SET is_active = false WHERE table_id = $1', [tableId]);

    await query('DELETE FROM tables WHERE id = $1', [tableId]);

    // Audit log
    await AuditService.logAction(req.user!.userId, AuditAction.DELETE, 'tables', tableId);

    res.json({
      success: true,
      data: { message: 'Table deleted successfully' },
      timestamp: new Date(),
    });
  })
);

// Assign waiter to table
router.post(
  '/:tableId/assign-waiter',
  requireRole(UserRole.ADMIN, UserRole.HOST),
  asyncHandler(async (req: Request, res: Response) => {
    const { tableId } = req.params;
    const { waiterId } = req.body;

    const result = await query(
      'UPDATE tables SET assigned_waiter_id = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [waiterId, tableId]
    );

    if (result.rows.length === 0) {
      throw new AppError('TABLE_NOT_FOUND', 404, 'Table not found');
    }

    // Audit log
    await AuditService.logAction(
      req.user!.userId,
      AuditAction.UPDATE,
      'tables',
      tableId,
      { assigned_waiter_id: waiterId }
    );

    res.json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

export default router;
