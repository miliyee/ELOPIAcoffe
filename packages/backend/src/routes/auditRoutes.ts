import { Router, Request, Response } from 'express';
import { requireRole } from '../middleware/auth';
import { UserRole } from '../types';
import { asyncHandler } from '../middleware/errorHandler';
import AuditService from '../services/AuditService';

const router = Router();

// Get audit logs (Admin only)
router.get(
  '/',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const { userId, action, entity, limit = 20, page = 1 } = req.query;

    const offset = ((page as number) - 1) * (limit as number);

    const { logs, total } = await AuditService.getAuditLogs({
      userId: userId as string | undefined,
      action: action as any,
      entity: entity as string | undefined,
      limit: limit as number,
      offset,
    });

    res.json({
      success: true,
      data: {
        items: logs,
        total,
        page,
        limit,
      },
      timestamp: new Date(),
    });
  })
);

// Get entity audit trail
router.get(
  '/entity/:entityId',
  requireRole(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const { entityId } = req.params;

    const trail = await AuditService.getEntityAuditTrail(entityId);

    res.json({
      success: true,
      data: trail,
      timestamp: new Date(),
    });
  })
);

export default router;
