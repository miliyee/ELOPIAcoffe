import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/database';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { requireRole } from '../middleware/auth';
import { UserRole } from '../types';
import AuditService from '../services/AuditService';
import { AuditAction } from '../types';

const router = Router();

// Get menu categories
router.get(
  '/categories/:restaurantId',
  asyncHandler(async (req: Request, res: Response) => {
    const { restaurantId } = req.params;

    const result = await query(
      'SELECT * FROM menu_categories WHERE restaurant_id = $1 AND is_active = true ORDER BY display_order',
      [restaurantId]
    );

    res.json({
      success: true,
      data: result.rows,
      timestamp: new Date(),
    });
  })
);

// Get menu items by category
router.get(
  '/items/category/:categoryId',
  asyncHandler(async (req: Request, res: Response) => {
    const { categoryId } = req.params;

    const result = await query(
      `SELECT * FROM menu_items WHERE category_id = $1 AND is_available = true
       ORDER BY display_order`,
      [categoryId]
    );

    res.json({
      success: true,
      data: result.rows,
      timestamp: new Date(),
    });
  })
);

// Get all menu items for restaurant
router.get(
  '/items/restaurant/:restaurantId',
  asyncHandler(async (req: Request, res: Response) => {
    const { restaurantId } = req.params;

    const result = await query(
      `SELECT m.*, c.name as category_name FROM menu_items m
       JOIN menu_categories c ON m.category_id = c.id
       WHERE m.restaurant_id = $1 AND m.is_available = true
       ORDER BY c.display_order, m.display_order`,
      [restaurantId]
    );

    res.json({
      success: true,
      data: result.rows,
      timestamp: new Date(),
    });
  })
);

// Create menu category (Admin only)
router.post(
  '/categories',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const { name, description, displayOrder } = req.body;

    const categoryId = uuidv4();
    const result = await query(
      `INSERT INTO menu_categories (id, restaurant_id, name, description, display_order, is_active)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [categoryId, req.user!.restaurantId, name, description, displayOrder || 0, true]
    );

    // Audit log
    await AuditService.logAction(
      req.user!.userId,
      AuditAction.CREATE,
      'menu_categories',
      categoryId,
      { name }
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

// Create menu item (Admin only)
router.post(
  '/items',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const {
      categoryId,
      name,
      description,
      sku,
      price,
      taxRate,
      preparationTime,
      imageUrl,
      displayOrder,
    } = req.body;

    const itemId = uuidv4();
    const result = await query(
      `INSERT INTO menu_items (
        id, category_id, restaurant_id, name, description, sku, price, tax_rate,
        preparation_time, image_url, is_available, display_order
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
      [
        itemId,
        categoryId,
        req.user!.restaurantId,
        name,
        description,
        sku,
        price,
        taxRate || 0,
        preparationTime || 15,
        imageUrl,
        true,
        displayOrder || 0,
      ]
    );

    // Audit log
    await AuditService.logAction(
      req.user!.userId,
      AuditAction.CREATE,
      'menu_items',
      itemId,
      { name, price }
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

// Update menu item (Admin only)
router.put(
  '/items/:itemId',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const { itemId } = req.params;
    const { name, price, description, isAvailable, taxRate, preparationTime } = req.body;

    const updates: string[] = [];
    const params: any[] = [];
    let paramCount = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramCount++}`);
      params.push(name);
    }
    if (price !== undefined) {
      updates.push(`price = $${paramCount++}`);
      params.push(price);
    }
    if (description !== undefined) {
      updates.push(`description = $${paramCount++}`);
      params.push(description);
    }
    if (isAvailable !== undefined) {
      updates.push(`is_available = $${paramCount++}`);
      params.push(isAvailable);
    }
    if (taxRate !== undefined) {
      updates.push(`tax_rate = $${paramCount++}`);
      params.push(taxRate);
    }
    if (preparationTime !== undefined) {
      updates.push(`preparation_time = $${paramCount++}`);
      params.push(preparationTime);
    }

    updates.push('updated_at = NOW()');
    params.push(itemId);

    const result = await query(
      `UPDATE menu_items SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      throw new AppError('ITEM_NOT_FOUND', 404, 'Menu item not found');
    }

    // Audit log
    await AuditService.logAction(
      req.user!.userId,
      AuditAction.UPDATE,
      'menu_items',
      itemId,
      { changes: req.body }
    );

    res.json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

export default router;
