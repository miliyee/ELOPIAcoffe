import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/database';
import { asyncHandler, AppError } from '../middleware/errorHandler';

const router = Router();

// Get user notifications
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const { unreadOnly = false, limit = 20, page = 1 } = req.query;
    const offset = ((page as number) - 1) * (limit as number);

    let sql = 'SELECT * FROM notifications WHERE user_id = $1';
    const params: any[] = [req.user!.userId];

    if (unreadOnly === 'true') {
      sql += ' AND read = false';
    }

    sql += ' ORDER BY created_at DESC LIMIT $2 OFFSET $3';
    params.push(limit, offset);

    const result = await query(sql, params);

    const countResult = await query(
      'SELECT COUNT(*) as total FROM notifications WHERE user_id = $1' +
      (unreadOnly === 'true' ? ' AND read = false' : ''),
      [req.user!.userId]
    );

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

// Mark notification as read
router.post(
  '/:notificationId/read',
  asyncHandler(async (req: Request, res: Response) => {
    const { notificationId } = req.params;

    const result = await query(
      'UPDATE notifications SET read = true WHERE id = $1 AND user_id = $2 RETURNING *',
      [notificationId, req.user!.userId]
    );

    if (result.rows.length === 0) {
      throw new AppError('NOTIFICATION_NOT_FOUND', 404, 'Notification not found');
    }

    res.json({
      success: true,
      data: result.rows[0],
      timestamp: new Date(),
    });
  })
);

// Mark all notifications as read
router.post(
  '/mark-all-read',
  asyncHandler(async (req: Request, res: Response) => {
    await query(
      'UPDATE notifications SET read = true WHERE user_id = $1',
      [req.user!.userId]
    );

    res.json({
      success: true,
      data: { message: 'All notifications marked as read' },
      timestamp: new Date(),
    });
  })
);

// Delete notification
router.delete(
  '/:notificationId',
  asyncHandler(async (req: Request, res: Response) => {
    const { notificationId } = req.params;

    const result = await query(
      'DELETE FROM notifications WHERE id = $1 AND user_id = $2 RETURNING id',
      [notificationId, req.user!.userId]
    );

    if (result.rows.length === 0) {
      throw new AppError('NOTIFICATION_NOT_FOUND', 404, 'Notification not found');
    }

    res.json({
      success: true,
      data: { message: 'Notification deleted' },
      timestamp: new Date(),
    });
  })
);

export default router;
