import { Router, Request, Response } from 'express';
import { query } from '../config/database';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { authMiddleware } from '../middleware/auth';

const router = Router();

/**
 * GET /api/attendance
 * Get all attendance records with optional filtering
 */
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const { employeeId, date, startDate, endDate } = req.query;

    let sql = `
      SELECT 
        id AS "_id",
        id,
        employee_id AS "employeeId",
        employee_name AS "employeeName",
        date,
        check_in AS "checkIn",
        check_out AS "checkOut",
        status,
        work_hours AS "workHours",
        overtime_hours AS "overtimeHours",
        notes,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM attendance
      WHERE 1=1
    `;
    
    const params: any[] = [];
    let paramCount = 1;

    if (employeeId) {
      sql += ` AND employee_id = $${paramCount}`;
      params.push(employeeId);
      paramCount++;
    }

    if (date) {
      sql += ` AND date = $${paramCount}`;
      params.push(date);
      paramCount++;
    }

    if (startDate) {
      sql += ` AND date >= $${paramCount}`;
      params.push(startDate);
      paramCount++;
    }

    if (endDate) {
      sql += ` AND date <= $${paramCount}`;
      params.push(endDate);
      paramCount++;
    }

    sql += ` ORDER BY date DESC, created_at DESC`;

    const result = await query(sql, params);

    res.json({
      success: true,
      data: result.rows,
      timestamp: new Date(),
    });
  })
);

/**
 * GET /api/attendance/:id
 * Get single attendance record by ID
 */
router.get(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const result = await query(
      `
      SELECT 
        id AS "_id",
        id,
        employee_id AS "employeeId",
        employee_name AS "employeeName",
        date,
        check_in AS "checkIn",
        check_out AS "checkOut",
        status,
        work_hours AS "workHours",
        overtime_hours AS "overtimeHours",
        notes,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM attendance
      WHERE id = $1
      `,
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError('NOT_FOUND', 404, 'Attendance record not found');
    }

    res.json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

/**
 * POST /api/attendance
 * Create new attendance record (check-in)
 */
router.post(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const {
      employeeId,
      employeeName,
      date,
      checkIn,
      checkOut,
      status,
      workHours,
      overtimeHours,
      notes,
    } = req.body;

    // Validate required fields
    if (!employeeId || !employeeName || !date) {
      throw new AppError('INVALID_REQUEST', 400, 'employeeId, employeeName, and date are required');
    }

    const result = await query(
      `
      INSERT INTO attendance (
        employee_id,
        employee_name,
        date,
        check_in,
        check_out,
        status,
        work_hours,
        overtime_hours,
        notes
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (employee_id, date) 
      DO UPDATE SET
        check_in = COALESCE(EXCLUDED.check_in, attendance.check_in),
        status = EXCLUDED.status,
        notes = EXCLUDED.notes,
        updated_at = CURRENT_TIMESTAMP
      RETURNING 
        id AS "_id",
        id,
        employee_id AS "employeeId",
        employee_name AS "employeeName",
        date,
        check_in AS "checkIn",
        check_out AS "checkOut",
        status,
        work_hours AS "workHours",
        overtime_hours AS "overtimeHours",
        notes,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      `,
      [
        employeeId,
        employeeName,
        date,
        checkIn || null,
        checkOut || null,
        status || 'present',
        workHours || 0,
        overtimeHours || 0,
        notes || '',
      ]
    );

    console.log('[ATTENDANCE API] ✓ Record created/updated:', {
      employeeName,
      date,
      status,
    });

    res.status(201).json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

/**
 * PUT /api/attendance/:id
 * Update attendance record (check-out, work hours)
 */
router.put(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const {
      checkIn,
      checkOut,
      status,
      workHours,
      overtimeHours,
      notes,
    } = req.body;

    // Build dynamic UPDATE query
    const updates: string[] = [];
    const params: any[] = [];
    let paramCount = 1;

    if (checkIn !== undefined) {
      updates.push(`check_in = $${paramCount}`);
      params.push(checkIn);
      paramCount++;
    }

    if (checkOut !== undefined) {
      updates.push(`check_out = $${paramCount}`);
      params.push(checkOut);
      paramCount++;
    }

    if (status !== undefined) {
      updates.push(`status = $${paramCount}`);
      params.push(status);
      paramCount++;
    }

    if (workHours !== undefined) {
      updates.push(`work_hours = $${paramCount}`);
      params.push(workHours);
      paramCount++;
    }

    if (overtimeHours !== undefined) {
      updates.push(`overtime_hours = $${paramCount}`);
      params.push(overtimeHours);
      paramCount++;
    }

    if (notes !== undefined) {
      updates.push(`notes = $${paramCount}`);
      params.push(notes);
      paramCount++;
    }

    if (updates.length === 0) {
      throw new AppError('INVALID_REQUEST', 400, 'No fields to update');
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    params.push(id);

    const result = await query(
      `
      UPDATE attendance
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING 
        id AS "_id",
        id,
        employee_id AS "employeeId",
        employee_name AS "employeeName",
        date,
        check_in AS "checkIn",
        check_out AS "checkOut",
        status,
        work_hours AS "workHours",
        overtime_hours AS "overtimeHours",
        notes,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      `,
      params
    );

    if (result.rows.length === 0) {
      throw new AppError('NOT_FOUND', 404, 'Attendance record not found');
    }

    console.log('[ATTENDANCE API] ✓ Record updated:', {
      id,
      checkOut: checkOut ? 'recorded' : 'not set',
      workHours,
    });

    res.json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

/**
 * DELETE /api/attendance/:id
 * Delete attendance record
 */
router.delete(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const result = await query(
      `DELETE FROM attendance WHERE id = $1 RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError('NOT_FOUND', 404, 'Attendance record not found');
    }

    console.log('[ATTENDANCE API] ✓ Record deleted:', id);

    res.json({
      success: true,
      data: { message: 'Attendance record deleted successfully' },
      timestamp: new Date(),
    });
  })
);

export default router;
