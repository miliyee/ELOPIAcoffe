import { API_ENDPOINTS } from '../config/api';
import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  _id?: string; // MongoDB ID field
  orderNumber: string;
  tableNumber?: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'pending' | 'preparing' | 'ready' | 'completed' | 'paid';
  priority: 'low' | 'medium' | 'high';
  createdAt: Date;
  createdBy: string;
  notes?: string;
}

interface OrderContextType {
  orders: Order[];
  loading: boolean;
  addOrder: (order: Order) => Promise<void>;
  updateOrderStatus: (orderId: string, status: Order['status']) => Promise<void>;
  completeOrder: (orderId: string) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<void>;
  clearPaidOrders: () => void;
  getOrdersByStatus: (status: Order['status']) => Order[];
  getKitchenOrders: () => Order[];
  getCashierOrders: () => Order[];
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Fetch orders from MongoDB API
  const fetchOrders = async () => {
    try {
      console.log('🔥 [OrderContext] Fetching orders from API');
      const response = await axios.get(API_ENDPOINTS.orders || `${API_ENDPOINTS.base}/orders`);
      
      if (response.data.success) {
        const fetchedOrders = response.data.data || [];
        // Convert date strings to Date objects
        const ordersWithDates = fetchedOrders.map((order: any) => ({
          ...order,
          createdAt: new Date(order.createdAt),
        }));
        
        // Apply localStorage overrides (local status changes take precedence)
        try {
          const overrides = localStorage.getItem('order-status-overrides');
          if (overrides) {
            const overrideMap = JSON.parse(overrides);
            ordersWithDates.forEach((order: any) => {
              const orderId = order.id || order._id;
              if (overrideMap[orderId]) {
                console.log('🔧 [OrderContext] Applying override for', orderId, ':', overrideMap[orderId]);
                order.status = overrideMap[orderId];
              }
            });
          }
        } catch (e) {
          console.warn('⚠️ [OrderContext] Failed to apply localStorage overrides:', e);
        }
        
        console.log('✅ [OrderContext] Loaded from MongoDB:', ordersWithDates.length, 'orders');
        setOrders(ordersWithDates);
      }
    } catch (error) {
      console.error('❌ [OrderContext] Error fetching orders:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  // Load on mount + poll for updates every 5 seconds
  useEffect(() => {
    console.log('🚀 [OrderContext] Component mounted - fetching from API');
    fetchOrders();
    
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, []);

  const addOrder = async (order: Order) => {
    try {
      console.log('🔥 [OrderContext] Adding order via API:', order);
      const response = await axios.post(API_ENDPOINTS.orders || `${API_ENDPOINTS.base}/orders`, order);
      
      if (response.data.success) {
        console.log('✅ [OrderContext] Order added, refreshing...');
        await fetchOrders();
      }
    } catch (error) {
      console.error('❌ [OrderContext] Error adding order:', error);
      alert('Failed to add order. Please check your connection.');
    }
  };

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    // Validate orderId parameter
    if (!orderId) {
      console.error('❌ [OrderContext] Cannot update order: invalid orderId');
      return;
    }
    
    // Normalize ID: find the order in current state and extract consistent ID
    const targetOrder = orders.find(o => o.id === orderId || o._id === orderId || String(o.id) === String(orderId));
    const normalizedId = targetOrder ? (targetOrder.id || targetOrder._id) : orderId;
    
    if (!normalizedId) {
      console.error('❌ [OrderContext] Cannot update order: unable to normalize orderId', orderId);
      return;
    }
    
    console.log('🔥 [OrderContext] Updating order status via API:', normalizedId, status);
    
    // AGGRESSIVE FIX: Try API first, but always fallback if it fails
    try {
      const response = await axios.put(`${API_ENDPOINTS.base}/orders/${normalizedId}`, { status });
      
      if (response.data.success) {
        console.log('✅ [OrderContext] Order status updated via API, refreshing...');
        
        // 🔔 CREATE WAITER NOTIFICATION WHEN ORDER BECOMES READY (after API confirms)
        if (status === 'ready' && targetOrder) {
          try {
            // Get waiter assignment for this table
            const waiterAssignments = localStorage.getItem('restaurant-waiter-assignments');
            const assignments = waiterAssignments ? JSON.parse(waiterAssignments) : {};
            
            // Find which waiter is assigned to this order's table
            let assignedWaiterId: string | null = null;
            let resolvedTableId: string | null = null;
            const tableNumber = targetOrder.tableNumber;
            
            if (tableNumber) {
              // Get table data to find tableId
              const tablesData = localStorage.getItem('restaurant-tables');
              const tables = tablesData ? JSON.parse(tablesData) : [];
              const table = tables.find((t: any) => 
                String(t.number) === String(tableNumber) || 
                t.number === tableNumber
              );
              
              if (table) {
                resolvedTableId = table.id; // Use actual table.id
                // Find waiter assigned to this table
                for (const [waiterId, tableIds] of Object.entries(assignments)) {
                  if ((tableIds as string[]).includes(table.id)) {
                    assignedWaiterId = waiterId;
                    break;
                  }
                }
              }
            }
            
            // Only create notification if waiter is assigned (prevent showing to everyone)
            if (assignedWaiterId) {
              // Create notification via MongoDB API
              const notification = {
                orderId: normalizedId,
                orderNumber: targetOrder.orderNumber,
                tableNumber: targetOrder.tableNumber,
                tableId: resolvedTableId || targetOrder.tableNumber, // Use resolved table.id when available
                items: targetOrder.items.map(i => i.name).join(', '),
                itemCount: targetOrder.items.length,
                status: 'pending',
                waiterId: assignedWaiterId,
                type: 'order-ready'
              };
              
              // Post to MongoDB API
              try {
                const notificationResponse = await axios.post(`${API_ENDPOINTS.base}/waiter-notifications`, notification);
                if (notificationResponse.data.success) {
                  console.log('🔔 [OrderContext] Created ready notification in MongoDB for waiter:', assignedWaiterId, notificationResponse.data.data);
                } else {
                  console.error('❌ [OrderContext] Failed to create notification via API:', notificationResponse.data);
                  // Fallback to localStorage
                  const notificationsData = localStorage.getItem('waiter-ready-notifications');
                  const notifications = notificationsData ? JSON.parse(notificationsData) : [];
                  notifications.push({ id: `ready-${normalizedId}-${Date.now()}`, ...notification, createdAt: new Date().toISOString() });
                  localStorage.setItem('waiter-ready-notifications', JSON.stringify(notifications));
                  console.log('🔔 [OrderContext] Created ready notification (fallback) for waiter:', assignedWaiterId);
                }
              } catch (apiError) {
                console.error('❌ [OrderContext] API error creating notification:', apiError);
                // Fallback to localStorage
                const notificationsData = localStorage.getItem('waiter-ready-notifications');
                const notifications = notificationsData ? JSON.parse(notificationsData) : [];
                notifications.push({ id: `ready-${normalizedId}-${Date.now()}`, ...notification, createdAt: new Date().toISOString() });
                localStorage.setItem('waiter-ready-notifications', JSON.stringify(notifications));
                console.log('🔔 [OrderContext] Created ready notification (fallback) for waiter:', assignedWaiterId);
              }
            } else {
              console.warn('⚠️ [OrderContext] No waiter assigned to table', tableNumber, '- notification not created');
            }
          } catch (error) {
            console.error('❌ [OrderContext] Failed to create notification:', error);
          }
        }
        
        // Clear localStorage override since MongoDB is now the source of truth
        try {
          const overrides = localStorage.getItem('order-status-overrides');
          if (overrides) {
            const overrideMap = JSON.parse(overrides);
            delete overrideMap[normalizedId];
            localStorage.setItem('order-status-overrides', JSON.stringify(overrideMap));
            console.log('🧹 [OrderContext] Cleared override for', normalizedId);
          }
        } catch (e) {
          console.warn('⚠️ [OrderContext] Failed to clear localStorage override:', e);
        }
        
        await fetchOrders();
        return;
      }
    } catch (error: any) {
      console.error('❌ [OrderContext] API update failed:', error.message);
    }
    
    // ALWAYS update local state as fallback (whether API failed or not)
    console.warn('⚠️ [OrderContext] Using local state fallback for order:', normalizedId);
    
    // 🔔 CREATE WAITER NOTIFICATION IN FALLBACK PATH (when API fails but local state updates)
    if (status === 'ready' && targetOrder) {
      try {
        // Get waiter assignment for this table
        const waiterAssignments = localStorage.getItem('restaurant-waiter-assignments');
        const assignments = waiterAssignments ? JSON.parse(waiterAssignments) : {};
        
        // Find which waiter is assigned to this order's table
        let assignedWaiterId: string | null = null;
        let resolvedTableId: string | null = null;
        const tableNumber = targetOrder.tableNumber;
        
        if (tableNumber) {
          // Get table data to find tableId
          const tablesData = localStorage.getItem('restaurant-tables');
          const tables = tablesData ? JSON.parse(tablesData) : [];
          const table = tables.find((t: any) => 
            String(t.number) === String(tableNumber) || 
            t.number === tableNumber
          );
          
          if (table) {
            resolvedTableId = table.id; // Use actual table.id
            // Find waiter assigned to this table
            for (const [waiterId, tableIds] of Object.entries(assignments)) {
              if ((tableIds as string[]).includes(table.id)) {
                assignedWaiterId = waiterId;
                break;
              }
            }
          }
        }
        
        // Only create notification if waiter is assigned (prevent showing to everyone)
        if (assignedWaiterId) {
          // Create notification via MongoDB API
          const notification = {
            orderId: normalizedId,
            orderNumber: targetOrder.orderNumber,
            tableNumber: targetOrder.tableNumber,
            tableId: resolvedTableId || targetOrder.tableNumber,
            items: targetOrder.items.map((i: any) => i.name).join(', '),
            itemCount: targetOrder.items.length,
            status: 'pending',
            waiterId: assignedWaiterId,
            type: 'order-ready'
          };
          
          // Post to MongoDB API
          try {
            const notificationResponse = await axios.post(`${API_ENDPOINTS.base}/waiter-notifications`, notification);
            if (notificationResponse.data.success) {
              console.log('🔔 [OrderContext] Created ready notification (fallback) in MongoDB for waiter:', assignedWaiterId, notificationResponse.data.data);
            } else {
              console.error('❌ [OrderContext] Failed to create notification via API (fallback):', notificationResponse.data);
              // Fallback to localStorage
              const notificationsData = localStorage.getItem('waiter-ready-notifications');
              const notifications = notificationsData ? JSON.parse(notificationsData) : [];
              notifications.push({ id: `ready-${normalizedId}-${Date.now()}`, ...notification, createdAt: new Date().toISOString() });
              localStorage.setItem('waiter-ready-notifications', JSON.stringify(notifications));
              console.log('🔔 [OrderContext] Created ready notification (double fallback) for waiter:', assignedWaiterId);
            }
          } catch (apiError) {
            console.error('❌ [OrderContext] API error creating notification (fallback):', apiError);
            // Fallback to localStorage
            const notificationsData = localStorage.getItem('waiter-ready-notifications');
            const notifications = notificationsData ? JSON.parse(notificationsData) : [];
            notifications.push({ id: `ready-${normalizedId}-${Date.now()}`, ...notification, createdAt: new Date().toISOString() });
            localStorage.setItem('waiter-ready-notifications', JSON.stringify(notifications));
            console.log('🔔 [OrderContext] Created ready notification (double fallback) for waiter:', assignedWaiterId);
          }
        } else {
          console.warn('⚠️ [OrderContext] No waiter assigned to table', tableNumber, '- notification not created (fallback)');
        }
      } catch (error) {
        console.error('❌ [OrderContext] Failed to create notification (fallback):', error);
      }
    }
    
    // Save to localStorage overrides
    try {
      const overrides = localStorage.getItem('order-status-overrides');
      const overrideMap = overrides ? JSON.parse(overrides) : {};
      overrideMap[normalizedId] = status;
      localStorage.setItem('order-status-overrides', JSON.stringify(overrideMap));
      console.log('💾 [OrderContext] Saved override to localStorage:', normalizedId, '→', status);
    } catch (e) {
      console.warn('⚠️ [OrderContext] Failed to save localStorage override:', e);
    }
    
    setOrders(prev => prev.map(order => {
      const matches = order.id === normalizedId || order._id === normalizedId || String(order.id) === String(normalizedId);
      if (matches) {
        console.log('✅ [OrderContext] Updated order locally:', normalizedId, 'to', status);
      }
      return matches ? { ...order, status } : order;
    }));
  };

  const completeOrder = async (orderId: string) => {
    await updateOrderStatus(orderId, 'completed');
  };

  const deleteOrder = async (orderId: string) => {
    try {
      console.log('🔥 [OrderContext] Deleting order via API:', orderId);
      const response = await axios.delete(`${API_ENDPOINTS.base}/orders/${orderId}`);
      
      if (response.data.success) {
        console.log('✅ [OrderContext] Order deleted, refreshing...');
        await fetchOrders();
      }
    } catch (error) {
      console.error('❌ [OrderContext] Error deleting order:', error);
      alert('Failed to delete order. Please check your connection.');
    }
  };

  const clearPaidOrders = () => {
    console.log('[OrderContext] clearPaidOrders not fully implemented for API');
    // Filter locally for now
    setOrders((prev) => prev.filter((order) => order.status !== 'paid'));
  };

  const getOrdersByStatus = (status: Order['status']) => {
    return orders.filter((order) => order.status === status);
  };

  const getKitchenOrders = () => {
    // Kitchen sees: pending, preparing, ready, completed (not paid)
    return orders.filter((order) =>
      ['pending', 'preparing', 'ready', 'completed'].includes(order.status)
    );
  };

  const getCashierOrders = () => {
    // Cashier sees: pending (just created), ready (finished cooking), paid (completed)
    return orders.filter((order) =>
      ['pending', 'ready', 'completed', 'paid'].includes(order.status)
    );
  };

  const value: OrderContextType = {
    orders,
    loading,
    addOrder,
    updateOrderStatus,
    completeOrder,
    deleteOrder,
    clearPaidOrders,
    getOrdersByStatus,
    getKitchenOrders,
    getCashierOrders,
  };

  return (
    <OrderContext.Provider value={value}>
      {children}
    </OrderContext.Provider>
  );
};

export const useOrderContext = () => {
  const context = useContext(OrderContext);
  if (context === undefined) {
    throw new Error('useOrderContext must be used within an OrderProvider');
  }
  return context;
};
