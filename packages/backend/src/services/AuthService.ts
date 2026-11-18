import { query } from '../config/database';
import { generateTokens, verifyRefreshToken } from '../config/jwt';
import { hashPassword, comparePassword, validatePassword } from '../utils/auth';
import { User, UserStatus, UserRole, JwtPayload, AuthToken } from '../types';
import { AppError } from '../middleware/errorHandler';

export class AuthService {
  async register(
    username: string,
    password: string,
    firstName: string,
    lastName: string,
    restaurantId: string
  ): Promise<{ user: User; tokens: AuthToken }> {
    // Validate password
    const validation = validatePassword(password);
    if (!validation.valid) {
      throw new AppError('INVALID_PASSWORD', 400, validation.errors.join(', '));
    }

    // Check if username exists
    const existingUser = await query(
      'SELECT id FROM users WHERE username = $1',
      [username]
    );

    if (existingUser.rows.length > 0) {
      throw new AppError('USERNAME_EXISTS', 400, 'Username already registered');
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user
    const result = await query(
      `INSERT INTO users (username, password_hash, first_name, last_name, role, restaurant_id, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, username, first_name, last_name, role, status, restaurant_id`,
      [username, passwordHash, firstName, lastName, UserRole.WAITER, restaurantId, UserStatus.ACTIVE]
    );

    const user = result.rows[0];

    const tokens = generateTokens({
      userId: user.id,
      email: user.username,
      role: user.role,
      restaurantId: user.restaurant_id,
    });

    return { user, tokens };
  }

  async login(username: string, password: string): Promise<{ user: User; tokens: AuthToken }> {
    // Find user
    const result = await query(
      'SELECT id, username, password_hash, first_name, last_name, role, status, restaurant_id, branch_id, assigned_kitchen FROM users WHERE username = $1',
      [username]
    );

    if (result.rows.length === 0) {
      throw new AppError('INVALID_CREDENTIALS', 401, 'Invalid username or password');
    }

    const user = result.rows[0];

    // Check status
    if (user.status !== UserStatus.ACTIVE) {
      throw new AppError('USER_INACTIVE', 401, 'User account is not active');
    }

    // Verify password
    const passwordMatch = await comparePassword(password, user.password_hash);
    if (!passwordMatch) {
      throw new AppError('INVALID_CREDENTIALS', 401, 'Invalid username or password');
    }

    // Update last login
    await query(
      'UPDATE users SET last_login = NOW() WHERE id = $1',
      [user.id]
    );

    const tokens = generateTokens({
      userId: user.id,
      email: user.username,
      role: user.role,
      restaurantId: user.restaurant_id,
      branchId: user.branch_id,
    });

    delete user.password_hash;
    
    console.log('🔥 [AUTH-SERVICE] Login successful for user:', user.username, 'role:', user.role, 'assignedKitchen:', user.assigned_kitchen);
    
    return { user, tokens };
  }

  async refreshTokens(refreshToken: string): Promise<AuthToken> {
    try {
      const payload = verifyRefreshToken(refreshToken);

      // Fetch latest user data
      const result = await query(
        'SELECT id, username, role, restaurant_id, branch_id, assigned_kitchen FROM users WHERE id = $1',
        [payload.userId]
      );

      if (result.rows.length === 0) {
        throw new AppError('USER_NOT_FOUND', 401, 'User not found');
      }

      const user = result.rows[0];

      const tokens = generateTokens({
        userId: user.id,
        email: user.username,
        role: user.role,
        restaurantId: user.restaurant_id,
        branchId: user.branch_id,
      });

      return tokens;
    } catch (error) {
      throw new AppError('INVALID_REFRESH_TOKEN', 401, 'Invalid refresh token');
    }
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    // Validate new password
    const validation = validatePassword(newPassword);
    if (!validation.valid) {
      throw new AppError('INVALID_PASSWORD', 400, validation.errors.join(', '));
    }

    // Get user
    const result = await query(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      throw new AppError('USER_NOT_FOUND', 404, 'User not found');
    }

    // Verify current password
    const passwordMatch = await comparePassword(
      currentPassword,
      result.rows[0].password_hash
    );
    if (!passwordMatch) {
      throw new AppError('INVALID_PASSWORD', 401, 'Current password is incorrect');
    }

    // Update password
    const newPasswordHash = await hashPassword(newPassword);
    await query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [newPasswordHash, userId]
    );
  }
}

export default new AuthService();
