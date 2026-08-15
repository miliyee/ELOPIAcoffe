import { query } from '../config/database';
import { PoolClient } from 'pg';
import { AuditLog, AuditAction } from '../types';
import { v4 as uuidv4 } from 'uuid';

export class AuditService {
  async logAction(
    userId: string,
    action: AuditAction,
    entity: string,
    entityId: string,
    changes?: Record<string, any>,
    metadata?: Record<string, any>,
    client?: PoolClient
  ): Promise<AuditLog> {
    const executeQuery = client ? (sql: string, params: any[]) => client.query(sql, params) : query;

    const result = await executeQuery(
      `INSERT INTO audit_logs (id, user_id, action, entity, entity_id, changes, metadata, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       RETURNING *`,
      [
        uuidv4(),
        userId,
        action,
        entity,
        entityId,
        JSON.stringify(changes || {}),
        JSON.stringify(metadata || {}),
      ]
    );

    return result.rows[0];
  }

  async getAuditLogs(
    filters?: {
      userId?: string;
      action?: AuditAction;
      entity?: string;
      startDate?: Date;
      endDate?: Date;
      limit?: number;
      offset?: number;
    }
  ): Promise<{ logs: AuditLog[]; total: number }> {
    let sql = 'SELECT * FROM audit_logs WHERE 1=1';
    const params: any[] = [];
    let paramCount = 1;

    if (filters?.userId) {
      sql += ` AND user_id = $${paramCount++}`;
      params.push(filters.userId);
    }

    if (filters?.action) {
      sql += ` AND action = $${paramCount++}`;
      params.push(filters.action);
    }

    if (filters?.entity) {
      sql += ` AND entity = $${paramCount++}`;
      params.push(filters.entity);
    }

    if (filters?.startDate) {
      sql += ` AND created_at >= $${paramCount++}`;
      params.push(filters.startDate);
    }

    if (filters?.endDate) {
      sql += ` AND created_at <= $${paramCount++}`;
      params.push(filters.endDate);
    }

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) as count FROM audit_logs WHERE 1=1 ${
        filters?.userId ? `AND user_id = $1` : ''
      }`,
      filters?.userId ? [filters.userId] : []
    );
    const total = countResult.rows[0].count;

    sql += ` ORDER BY created_at DESC`;

    if (filters?.limit) {
      sql += ` LIMIT $${paramCount++}`;
      params.push(filters.limit);
    }

    if (filters?.offset) {
      sql += ` OFFSET $${paramCount++}`;
      params.push(filters.offset);
    }

    const result = await query(sql, params);

    return {
      logs: result.rows,
      total,
    };
  }

  async getEntityAuditTrail(entityId: string): Promise<AuditLog[]> {
    const result = await query(
      `SELECT * FROM audit_logs WHERE entity_id = $1 ORDER BY created_at ASC`,
      [entityId]
    );

    return result.rows;
  }
}

export default new AuditService();
