import { Router, Request, Response } from 'express';
import { z } from 'zod';
import AuthService from '../services/AuthService';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { authMiddleware } from '../middleware/auth';
import { loginSchema, registerSchema } from '../utils/validators';
import AuditService from '../services/AuditService';
import { AuditAction } from '../types';

const router = Router();

// Login
router.post(
  '/login',
  asyncHandler(async (req: Request, res: Response) => {
    const body = loginSchema.parse(req.body);

    const { user, tokens } = await AuthService.login(body.username, body.password);

    // Log audit
    await AuditService.logAction(user.id, AuditAction.LOGIN, 'users', user.id);

    res.json({
      success: true,
      data: {
        user,
        ...tokens,
      },
      timestamp: new Date(),
    });
  })
);

// Register
router.post(
  '/register',
  asyncHandler(async (req: Request, res: Response) => {
    // Validate that restaurant exists and get ID from headers or body
    const restaurantId = req.body.restaurantId;

    if (!restaurantId) {
      throw new AppError('INVALID_REQUEST', 400, 'Restaurant ID is required');
    }

    const body = registerSchema.parse(req.body);

    const { user, tokens } = await AuthService.register(
      body.username,
      body.password,
      body.firstName,
      body.lastName,
      restaurantId
    );

    // Log audit
    await AuditService.logAction(user.id, AuditAction.CREATE, 'users', user.id, {
      role: user.role,
    });

    res.status(201).json({
      success: true,
      data: {
        user,
        ...tokens,
      },
      timestamp: new Date(),
    });
  })
);

// Refresh token
router.post(
  '/refresh',
  asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new AppError('INVALID_REQUEST', 400, 'Refresh token is required');
    }

    const tokens = await AuthService.refreshTokens(refreshToken);

    res.json({
      success: true,
      data: tokens,
      timestamp: new Date(),
    });
  })
);

// Change password
router.post(
  '/change-password',
  authMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      throw new AppError('INVALID_REQUEST', 400, 'Current and new password are required');
    }

    await AuthService.changePassword(req.user!.id, currentPassword, newPassword);

    // Log audit
    await AuditService.logAction(req.user!.id, AuditAction.UPDATE, 'users', req.user!.id, {
      action: 'password_change',
    });

    res.json({
      success: true,
      message: 'Password changed successfully',
      timestamp: new Date(),
    });
  })
);

// 🔥 VERIFY PASSWORD - For admin delete confirmation
router.post(
  '/verify-password',
  asyncHandler(async (req: Request, res: Response) => {
    const { username, password } = req.body;

    if (!username || !password) {
      throw new AppError('INVALID_REQUEST', 400, 'Username and password are required');
    }

    console.log('[AUTH] 🔒 Verifying password for user:', username);

    try {
      // Use existing login logic to verify credentials
      const { user } = await AuthService.login(username, password);
      
      console.log('[AUTH] ✅ Password verified for user:', user.username);
      
      res.json({
        success: true,
        message: 'Password verified',
        data: {
          userId: user.id,
          username: user.username,
          role: user.role,
        },
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('[AUTH] ❌ Password verification failed:', error);
      throw new AppError('UNAUTHORIZED', 401, 'Invalid credentials');
    }
  })
);

    await AuthService.changePassword(req.user!.userId, currentPassword, newPassword);

    // Log audit
    await AuditService.logAction(
      req.user!.userId,
      AuditAction.UPDATE,
      'users',
      req.user!.userId,
      { action: 'password_changed' }
    );

    res.json({
      success: true,
      data: { message: 'Password changed successfully' },
      timestamp: new Date(),
    });
  })
);

// Logout
router.post(
  '/logout',
  authMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    // Log audit
    await AuditService.logAction(req.user!.userId, AuditAction.LOGOUT, 'users', req.user!.userId);

    res.json({
      success: true,
      data: { message: 'Logged out successfully' },
      timestamp: new Date(),
    });
  })
);

// Get current user
router.get(
  '/me',
  authMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    res.json({
      success: true,
      data: req.user,
      timestamp: new Date(),
    });
  })
);

export default router;
