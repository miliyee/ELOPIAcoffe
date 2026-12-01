import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/database';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { requireRole } from '../middleware/auth';
import { UserRole, UserStatus } from '../types';
import { hashPassword } from '../utils/auth';
import AuditService from '../services/AuditService';
import { AuditAction } from '../types';

const router = Router();

// Get all users in restaurant
router.get(
  '/',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const { role, status } = req.query;

    let sql = 'SELECT id, username, first_name, last_name, role, status, branch_id, assigned_kitchen, created_at, password FROM users WHERE restaurant_id = $1';
    const params: any[] = [req.user!.restaurantId];
    let paramCount = 2;

    if (role) {
      sql += ` AND role = $${paramCount++}`;
      params.push(role);
    }
    if (status) {
      sql += ` AND status = $${paramCount++}`;
      params.push(status);
    }

    sql += ' ORDER BY created_at DESC';

    const result = await query(sql, params);

    res.json({
      success: true,
      data: result.rows,
      timestamp: new Date(),
    });
  })
);

// Get user by ID
router.get(
  '/:userId',
  asyncHandler(async (req: Request, res: Response) => {
    const { userId } = req.params;

    const result = await query(
      `SELECT id, username, first_name, last_name, role, status, branch_id, assigned_kitchen, created_at, password
       FROM users WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      throw new AppError('USER_NOT_FOUND', 404, 'User not found');
    }

    res.json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

// Create user (Admin only)
router.post(
  '/',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const { username, firstName, lastName, role, branchId, password, assignedKitchen } = req.body;

    // Verify username doesn't exist
    const existingResult = await query(
      'SELECT id FROM users WHERE username = $1',
      [username]
    );

    if (existingResult.rows.length > 0) {
      throw new AppError('USERNAME_EXISTS', 400, 'Username already registered');
    }

    const userId = uuidv4();
    const passwordHash = await hashPassword(password);

    const result = await query(
      `INSERT INTO users (id, username, password_hash, password, first_name, last_name, role, status, restaurant_id, branch_id, assigned_kitchen)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id, username, first_name, last_name, role, status, branch_id, assigned_kitchen, password`,
      [
        userId,
        username,
        passwordHash,
        password,  // 🔥 Store plain password for Account page visibility
        firstName,
        lastName,
        role || UserRole.WAITER,
        UserStatus.ACTIVE,
        req.user!.restaurantId,
        branchId,
        assignedKitchen || null,
      ]
    );

    // Audit log
    await AuditService.logAction(
      req.user!.userId,
      AuditAction.CREATE,
      'users',
      userId,
      { username, role }
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

// Update user (Admin only)
router.put(
  '/:userId',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const { userId } = req.params;
    const { firstName, lastName, role, status, branchId, assignedKitchen, password } = req.body;

    const updates: string[] = [];
    const params: any[] = [];
    let paramCount = 1;

    if (firstName !== undefined) {
      updates.push(`first_name = $${paramCount++}`);
      params.push(firstName);
    }
    if (lastName !== undefined) {
      updates.push(`last_name = $${paramCount++}`);
      params.push(lastName);
    }
    if (role !== undefined) {
      updates.push(`role = $${paramCount++}`);
      params.push(role);
    }
    if (status !== undefined) {
      updates.push(`status = $${paramCount++}`);
      params.push(status);
    }
    if (branchId !== undefined) {
      updates.push(`branch_id = $${paramCount++}`);
      params.push(branchId);
    }
    if (assignedKitchen !== undefined) {
      updates.push(`assigned_kitchen = $${paramCount++}`);
      params.push(assignedKitchen);
    }
    // 🔥 AGGRESSIVE FIX: Update both password_hash and plain password
    if (password !== undefined && password !== '') {
      const passwordHash = await hashPassword(password);
      updates.push(`password_hash = $${paramCount++}`);
      params.push(passwordHash);
      updates.push(`password = $${paramCount++}`);
      params.push(password);
    }

    updates.push('updated_at = NOW()');
    params.push(userId);

    const result = await query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramCount}
       RETURNING id, username, first_name, last_name, role, status, branch_id, assigned_kitchen, password`,
      params
    );

    if (result.rows.length === 0) {
      throw new AppError('USER_NOT_FOUND', 404, 'User not found');
    }

    // Audit log
    await AuditService.logAction(
      req.user!.userId,
      AuditAction.UPDATE,
      'users',
      userId,
      req.body
    );

    res.json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

// Delete user (Admin only)
router.delete(
  '/:userId',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const { userId } = req.params;

    // Soft delete by marking inactive
    const result = await query(
      'UPDATE users SET status = $1 WHERE id = $2 RETURNING id',
      [UserStatus.INACTIVE, userId]
    );

    if (result.rows.length === 0) {
      throw new AppError('USER_NOT_FOUND', 404, 'User not found');
    }

    // Audit log
    await AuditService.logAction(
      req.user!.userId,
      AuditAction.DELETE,
      'users',
      userId
    );

    res.json({
      success: true,
      data: { message: 'User deleted' },
      timestamp: new Date(),
    });
  })
);

export default router;
