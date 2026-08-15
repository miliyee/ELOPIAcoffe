import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/database';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { requireRole, optionalAuth } from '../middleware/auth';
import { UserRole } from '../types';

const router = Router();

// Submit feedback (Public - after scanning QR, no auth required but table_id verified)
router.post(
  '/',
  optionalAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const { orderId, rating, comment, foodRating, serviceRating, isAnonymous } = req.body;

    // Verify order exists
    const orderResult = await query(
      'SELECT id, table_id FROM orders WHERE id = $1',
      [orderId]
    );

    if (orderResult.rows.length === 0) {
      throw new AppError('ORDER_NOT_FOUND', 404, 'Order not found');
    }

    const order = orderResult.rows[0];

    const feedbackId = uuidv4();
    const result = await query(
      `INSERT INTO feedback (id, order_id, table_id, rating, comment, food_rating, service_rating, is_anonymous)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [feedbackId, orderId, order.table_id, rating, comment, foodRating, serviceRating, isAnonymous]
    );

    // Emit socket notification to admin
    const io = req.app.get('io');
    io.emit('new_feedback', {
      feedbackId,
      orderId,
      rating,
      timestamp: new Date(),
    });

    res.status(201).json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

// Get feedback (Admin only)
router.get(
  '/',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const { page = 1, limit = 20 } = req.query;
    const offset = ((page as number) - 1) * (limit as number);

    const result = await query(
      `SELECT f.*, o.order_number FROM feedback f
       JOIN orders o ON f.order_id = o.id
       ORDER BY f.created_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const countResult = await query('SELECT COUNT(*) as total FROM feedback');

    res.json({
      success: true,
      data: {
        items: result.rows,
        total: countResult.rows[0].total,
        page,
        limit,
      },
      timestamp: new Date(),
    });
  })
);

// Get feedback analytics
router.get(
  '/analytics/summary',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const avgRatingResult = await query(
      'SELECT AVG(rating) as average_rating, COUNT(*) as total FROM feedback'
    );

    const byRatingResult = await query(
      `SELECT rating, COUNT(*) as count FROM feedback GROUP BY rating ORDER BY rating DESC`
    );

    const foodRatingResult = await query(
      'SELECT AVG(food_rating) as average_food_rating FROM feedback'
    );

    const serviceRatingResult = await query(
      'SELECT AVG(service_rating) as average_service_rating FROM feedback'
    );

    const recentResult = await query(
      `SELECT f.*, o.order_number FROM feedback f
       JOIN orders o ON f.order_id = o.id
       ORDER BY f.created_at DESC LIMIT 10`
    );

    res.json({
      success: true,
      data: {
        averageRating: avgRatingResult.rows[0].average_rating,
        totalFeedback: avgRatingResult.rows[0].total,
        byRating: byRatingResult.rows,
        averageFoodRating: foodRatingResult.rows[0].average_food_rating,
        averageServiceRating: serviceRatingResult.rows[0].average_service_rating,
        recentFeedback: recentResult.rows,
      },
      timestamp: new Date(),
    });
  })
);

export default router;
