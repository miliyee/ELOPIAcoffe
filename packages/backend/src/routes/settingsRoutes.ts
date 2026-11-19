import { Router, Request, Response } from 'express';
import { query } from '../config/database';
import { asyncHandler, AppError } from '../middleware/errorHandler';

const router = Router();

/**
 * GET /api/settings
 * Get all settings or filter by category
 */
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const { category } = req.query;

    let sql = `
      SELECT 
        id,
        key,
        value,
        category,
        data_type AS "dataType",
        is_public AS "isPublic",
        description,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM settings
      WHERE 1=1
    `;
    
    const params: any[] = [];

    if (category) {
      sql += ` AND category = $1`;
      params.push(category);
    }

    sql += ` ORDER BY category, key`;

    const result = await query(sql, params);

    res.json({
      success: true,
      data: result.rows,
      timestamp: new Date(),
    });
  })
);

/**
 * GET /api/settings/:key
 * Get single setting by key
 */
router.get(
  '/:key',
  asyncHandler(async (req: Request, res: Response) => {
    const { key } = req.params;

    const result = await query(
      `
      SELECT 
        id,
        key,
        value,
        category,
        data_type AS "dataType",
        is_public AS "isPublic",
        description,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM settings
      WHERE key = $1
      `,
      [key]
    );

    if (result.rows.length === 0) {
      throw new AppError('NOT_FOUND', 404, 'Setting not found');
    }

    res.json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

/**
 * POST /api/settings
 * Create new setting
 */
router.post(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const {
      key,
      value,
      category,
      dataType,
      isPublic,
      description,
    } = req.body;

    // Validate required fields
    if (!key || value === undefined) {
      throw new AppError('INVALID_REQUEST', 400, 'key and value are required');
    }

    const result = await query(
      `
      INSERT INTO settings (
        key,
        value,
        category,
        data_type,
        is_public,
        description
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING 
        id,
        key,
        value,
        category,
        data_type AS "dataType",
        is_public AS "isPublic",
        description,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      `,
      [
        key,
        String(value),
        category || 'general',
        dataType || 'string',
        isPublic !== undefined ? isPublic : false,
        description || '',
      ]
    );

    console.log('[SETTINGS API] ✓ Setting created:', key);

    res.status(201).json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

/**
 * PUT /api/settings/:key
 * Update existing setting
 */
router.put(
  '/:key',
  asyncHandler(async (req: Request, res: Response) => {
    const { key } = req.params;
    const {
      value,
      category,
      dataType,
      isPublic,
      description,
    } = req.body;

    // Build dynamic UPDATE query
    const updates: string[] = [];
    const params: any[] = [];
    let paramCount = 1;

    if (value !== undefined) {
      updates.push(`value = $${paramCount}`);
      params.push(String(value));
      paramCount++;
    }

    if (category !== undefined) {
      updates.push(`category = $${paramCount}`);
      params.push(category);
      paramCount++;
    }

    if (dataType !== undefined) {
      updates.push(`data_type = $${paramCount}`);
      params.push(dataType);
      paramCount++;
    }

    if (isPublic !== undefined) {
      updates.push(`is_public = $${paramCount}`);
      params.push(isPublic);
      paramCount++;
    }

    if (description !== undefined) {
      updates.push(`description = $${paramCount}`);
      params.push(description);
      paramCount++;
    }

    if (updates.length === 0) {
      throw new AppError('INVALID_REQUEST', 400, 'No fields to update');
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    params.push(key);

    const result = await query(
      `
      UPDATE settings
      SET ${updates.join(', ')}
      WHERE key = $${paramCount}
      RETURNING 
        id,
        key,
        value,
        category,
        data_type AS "dataType",
        is_public AS "isPublic",
        description,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      `,
      params
    );

    if (result.rows.length === 0) {
      throw new AppError('NOT_FOUND', 404, 'Setting not found');
    }

    console.log('[SETTINGS API] ✓ Setting updated:', key);

    res.json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

/**
 * DELETE /api/settings/:key
 * Delete setting
 */
router.delete(
  '/:key',
  asyncHandler(async (req: Request, res: Response) => {
    const { key } = req.params;

    const result = await query(
      `DELETE FROM settings WHERE key = $1 RETURNING id`,
      [key]
    );

    if (result.rows.length === 0) {
      throw new AppError('NOT_FOUND', 404, 'Setting not found');
    }

    console.log('[SETTINGS API] ✓ Setting deleted:', key);

    res.json({
      success: true,
      data: { message: 'Setting deleted successfully' },
      timestamp: new Date(),
    });
  })
);

export default router;
