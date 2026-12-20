import { query, beginTransaction, commit, rollback } from '../config/database';
import { Order, OrderStatus, OrderItem, OrderStatusHistory, AuditAction } from '../types';
import { AppError } from '../middleware/errorHandler';
import { PoolClient } from 'pg';
import { v4 as uuidv4 } from 'uuid';
import AuditService from './AuditService';

export class OrderService {
  private generateOrderNumber(): string {
    const prefix = process.env.ORDER_PREFIX || 'ORD';
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substr(2, 5).toUpperCase();
    return `${prefix}${timestamp}${random}`;
  }

  async createOrder(
    restaurantId: string,
    branchId: string,
    tableId: string,
    tableSessionId: string,
    waiterId: string,
    items: Array<{
      menuItemId: string;
      quantity: number;
      variantId?: string;
      addOns?: string[];
      specialInstructions?: string;
    }>,
    userId: string,
    notes?: string
  ): Promise<Order> {
    const client = await beginTransaction();

    try {
      // Verify table exists and get session
      const tableResult = await client.query(
        'SELECT id FROM tables WHERE id = $1 AND branch_id = $2',
        [tableId, branchId]
      );

      if (tableResult.rows.length === 0) {
        throw new AppError('TABLE_NOT_FOUND', 404, 'Table not found');
      }

      const sessionResult = await client.query(
        'SELECT id FROM table_sessions WHERE id = $1 AND table_id = $2',
        [tableSessionId, tableId]
      );

      if (sessionResult.rows.length === 0) {
        throw new AppError('SESSION_NOT_FOUND', 404, 'Table session not found');
      }

      // Create order
      const orderId = uuidv4();
      const orderNumber = this.generateOrderNumber();

      let subtotal = 0;
      let tax = 0;

      // Calculate totals
      for (const item of items) {
        const menuItemResult = await client.query(
          'SELECT price, tax_rate FROM menu_items WHERE id = $1 AND restaurant_id = $2',
          [item.menuItemId, restaurantId]
        );

        if (menuItemResult.rows.length === 0) {
          throw new AppError('ITEM_NOT_FOUND', 404, `Menu item not found: ${item.menuItemId}`);
        }

        const menuItem = menuItemResult.rows[0];
        const itemSubtotal = menuItem.price * item.quantity;
        const itemTax = itemSubtotal * (menuItem.tax_rate / 100);

        subtotal += itemSubtotal;
        tax += itemTax;
      }

      const total = subtotal + tax;

      const orderResult = await client.query(
        `INSERT INTO orders (
          id, order_number, restaurant_id, branch_id, table_id, table_session_id,
          waiter_id, status, subtotal, tax, total, notes
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *`,
        [
          orderId,
          orderNumber,
          restaurantId,
          branchId,
          tableId,
          tableSessionId,
          waiterId,
          OrderStatus.DRAFT,
          subtotal,
          tax,
          total,
          notes,
        ]
      );

      const order = orderResult.rows[0];

      // Add items
      for (const item of items) {
        const menuItemResult = await client.query(
          'SELECT price FROM menu_items WHERE id = $1',
          [item.menuItemId]
        );
        const menuItem = menuItemResult.rows[0];
        const itemSubtotal = menuItem.price * item.quantity;

        const orderItemId = uuidv4();
        await client.query(
          `INSERT INTO order_items (
            id, order_id, menu_item_id, quantity, unit_price, variant_id, special_instructions, subtotal
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            orderItemId,
            orderId,
            item.menuItemId,
            item.quantity,
            menuItem.price,
            item.variantId,
            item.specialInstructions,
            itemSubtotal,
          ]
        );

        // Add add-ons
        if (item.addOns && item.addOns.length > 0) {
          for (const addOnId of item.addOns) {
            const addOnResult = await client.query(
              'SELECT price FROM menu_add_ons WHERE id = $1',
              [addOnId]
            );

            if (addOnResult.rows.length > 0) {
              await client.query(
                'INSERT INTO order_item_add_ons (id, order_item_id, add_on_id, price) VALUES ($1, $2, $3, $4)',
                [uuidv4(), orderItemId, addOnId, addOnResult.rows[0].price]
              );
            }
          }
        }
      }

      // Log audit
      await AuditService.logAction(
        userId,
        AuditAction.CREATE,
        'orders',
        orderId,
        { orderNumber, status: OrderStatus.DRAFT },
        client
      );

      await commit(client);

      return {
        ...order,
        items: items,
      };
    } catch (error) {
      await rollback(client);
      throw error;
    }
  }

  async submitOrder(orderId: string, userId: string): Promise<Order> {
    const client = await beginTransaction();

    try {
      // Get order
      const orderResult = await client.query(
        'SELECT * FROM orders WHERE id = $1',
        [orderId]
      );

      if (orderResult.rows.length === 0) {
        throw new AppError('ORDER_NOT_FOUND', 404, 'Order not found');
      }

      const order = orderResult.rows[0];

      if (order.status !== OrderStatus.DRAFT) {
        throw new AppError(
          'INVALID_STATUS',
          400,
          `Cannot submit order with status: ${order.status}`
        );
      }

      // Update order status
      const updateResult = await client.query(
        `UPDATE orders SET status = $1, submitted_at = NOW(), updated_at = NOW()
         WHERE id = $2 RETURNING *`,
        [OrderStatus.SUBMITTED, orderId]
      );

      const updatedOrder = updateResult.rows[0];

      // Create kitchen ticket
      const ticketResult = await client.query(
        `INSERT INTO kitchen_tickets (id, order_id, status, received_at)
         VALUES ($1, $2, $3, NOW()) RETURNING *`,
        [uuidv4(), orderId, 'new']
      );

      // Record status change
      await client.query(
        `INSERT INTO order_status_history (id, order_id, status, changed_by, changed_at)
         VALUES ($1, $2, $3, $4, NOW())`,
        [uuidv4(), orderId, OrderStatus.SUBMITTED, userId]
      );

      // Audit log
      await AuditService.logAction(
        userId,
        AuditAction.UPDATE,
        'orders',
        orderId,
        { oldStatus: order.status, newStatus: OrderStatus.SUBMITTED },
        client
      );

      await commit(client);

      return updatedOrder;
    } catch (error) {
      await rollback(client);
      throw error;
    }
  }

  async getOrdersByTable(tableId: string): Promise<Order[]> {
    const result = await query(
      `SELECT * FROM orders WHERE table_id = $1 ORDER BY created_at DESC`,
      [tableId]
    );

    return result.rows;
  }

  async getOrderById(orderId: string): Promise<Order | null> {
    const result = await query(
      'SELECT * FROM orders WHERE id = $1',
      [orderId]
    );

    return result.rows[0] || null;
  }

  async updateOrderStatus(
    orderId: string,
    newStatus: OrderStatus,
    userId: string,
    metadata?: Record<string, any>
  ): Promise<Order> {
    const client = await beginTransaction();

    try {
      const orderResult = await client.query(
        'SELECT * FROM orders WHERE id = $1',
        [orderId]
      );

      if (orderResult.rows.length === 0) {
        throw new AppError('ORDER_NOT_FOUND', 404, 'Order not found');
      }

      const order = orderResult.rows[0];

      // Update order
      const updateResult = await client.query(
        `UPDATE orders SET status = $1, updated_at = NOW()
         WHERE id = $2 RETURNING *`,
        [newStatus, orderId]
      );

      const updatedOrder = updateResult.rows[0];

      // Record status history
      await client.query(
        `INSERT INTO order_status_history (id, order_id, status, changed_by, changed_at, metadata)
         VALUES ($1, $2, $3, $4, NOW(), $5)`,
        [uuidv4(), orderId, newStatus, userId, JSON.stringify(metadata || {})]
      );

      // Audit log
      await AuditService.logAction(
        userId,
        AuditAction.UPDATE,
        'orders',
        orderId,
        { oldStatus: order.status, newStatus },
        client
      );

      await commit(client);

      return updatedOrder;
    } catch (error) {
      await rollback(client);
      throw error;
    }
  }

  async deleteOrder(orderId: string): Promise<boolean> {
    const client = await beginTransaction();

    try {
      console.log('🔥 [OrderService] Deleting order:', orderId);

      // Check if order exists
      const orderResult = await client.query(
        'SELECT * FROM orders WHERE id = $1',
        [orderId]
      );

      if (orderResult.rows.length === 0) {
        console.log('❌ [OrderService] Order not found:', orderId);
        return false;
      }

      // Delete order items add-ons first (foreign key constraint)
      await client.query(
        `DELETE FROM order_item_add_ons 
         WHERE order_item_id IN (SELECT id FROM order_items WHERE order_id = $1)`,
        [orderId]
      );

      // Delete order items
      await client.query('DELETE FROM order_items WHERE order_id = $1', [orderId]);

      // Delete status history
      await client.query('DELETE FROM order_status_history WHERE order_id = $1', [orderId]);

      // Delete kitchen tickets
      await client.query('DELETE FROM kitchen_tickets WHERE order_id = $1', [orderId]);

      // Finally delete the order
      const deleteResult = await client.query(
        'DELETE FROM orders WHERE id = $1',
        [orderId]
      );

      await commit(client);

      console.log('✅ [OrderService] Order deleted successfully:', orderId);
      return true;
    } catch (error) {
      await rollback(client);
      console.error('❌ [OrderService] Error deleting order:', error);
      throw error;
    }
  }
}

export default new OrderService();
