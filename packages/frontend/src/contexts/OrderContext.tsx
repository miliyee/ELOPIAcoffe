import { API_ENDPOINTS } from '../config/api';
import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

export type KitchenId = 'kitchen1' | 'kitchen2';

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
  assignedKitchen?: KitchenId;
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
  getKitchenOrders: (kitchenId?: KitchenId) => Order[];
  getCashierOrders: () => Order[];
  useKitchen1Orders: () => Order[];
  useKitchen2Orders: () => Order[];
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [previousReadyOrderIds, setPreviousReadyOrderIds] = useState<Set<string>>(new Set());

  // Fetch orders from MongoDB API
  const fetchOrders = async (kitchenId?: KitchenId) => {
    try {
      // Build API URL with optional kitchenId filter for server-side filtering
      let apiUrl = API_ENDPOINTS.orders || `${API_ENDPOINTS.base}/orders`;
      if (kitchenId) {
        apiUrl += `?assignedKitchen=${kitchenId}`;
        console.log(`🔥 [OrderContext] Fetching orders from API (filtered by ${kitchenId})`);
      } else {
        console.log('🔥 [OrderContext] Fetching orders from API (all kitchens)');
      }
      
      const response = await axios.get(apiUrl);
      
      if (response.data.success) {
        const fetchedOrders = response.data.data || [];
        // Convert date strings to Date objects - use DB state as single source of truth
        const ordersWithDates = fetchedOrders.map((order: any) => ({
          ...order,
          createdAt: new Date(order.createdAt),
        }));
        
        // Track new ready orders for cross-device sync verification
        const readyOrders = ordersWithDates.filter((o: any) => o.status === 'ready');
        const currentReadyIds = new Set(readyOrders.map((o: any) => o.id || o._id));
        
        // Detect NEW ready orders that weren't ready before
        const newReadyOrders = readyOrders.filter((o: any) => !previousReadyOrderIds.has(o.id || o._id));
        
        // Always log new ready count for cross-device sync verification
        console.log(`✅ [OrderContext] Loaded ${ordersWithDates.length} orders (${readyOrders.length} ready, ${newReadyOrders.length} new ready)`);
        console.log(`[SYNC] Loaded ${newReadyOrders.length} new ready orders from API`);
        if (newReadyOrders.length > 0) {
          console.log('[SYNC] New ready order IDs:', newReadyOrders.map((o: any) => o.orderNumber).join(', '));
        }
        
        // Update tracking state
        setPreviousReadyOrderIds(currentReadyIds);
        setOrders(ordersWithDates);
      }
    } catch (error) {
      console.error('❌ [OrderContext] Error fetching orders:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  // Smart polling: longer interval + pause when tab hidden
  useEffect(() => {
    console.log('🚀 [OrderContext] Component mounted - fetching from API');
    fetchOrders();
    
    let interval: NodeJS.Timeout;
    let isTabVisible = true;
    
    const startPolling = () => {
      // Poll every 3 seconds when active, 15 seconds when tab hidden
      const pollInterval = isTabVisible ? 3000 : 15000;
      interval = setInterval(fetchOrders, pollInterval);
    };
    
    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      clearInterval(interval);
      if (isTabVisible) {
        fetchOrders(); // Immediate fetch when tab becomes visible
      }
      startPolling();
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    startPolling();
    
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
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
    console.log('🔥🔥🔥 [OrderContext] updateOrderStatus CALLED');
    console.log('   - orderId:', orderId);
    console.log('   - status:', status);
    
    // Validate orderId parameter
    if (!orderId) {
      console.error('❌ [OrderContext] Cannot update order: invalid orderId');
      alert('❌ Error: Invalid order ID. Cannot update order status.');
      return;
    }
    
    // Normalize ID: find the order in current state and extract consistent ID
    const targetOrder = orders.find(o => o.id === orderId || o._id === orderId || String(o.id) === String(orderId));
    console.log('   - targetOrder found:', !!targetOrder);
    
    const normalizedId = targetOrder ? (targetOrder.id || targetOrder._id) : orderId;
    console.log('   - normalizedId:', normalizedId);
    
    if (!normalizedId) {
      console.error('❌ [OrderContext] Cannot update order: unable to normalize orderId', orderId);
      alert('❌ Error: Unable to find order. Please refresh the page.');
      return;
    }
    
    console.log('🔥 [OrderContext] Updating order status via API:', normalizedId, status);
    console.log('   - Full URL:', `${API_ENDPOINTS.base}/api/orders/${normalizedId}`);
    
    try {
      console.log('   - Sending PUT request...');
      const response = await axios.put(`${API_ENDPOINTS.base}/api/orders/${normalizedId}`, { status });
      console.log('   - Response received:', response.data);
      
      if (response.data.success) {
        console.log('✅ [OrderContext] Order status updated via API, refreshing...');
        alert('✅ Order status updated to: ' + status);
        
        // 🔔 CREATE WAITER NOTIFICATION WHEN ORDER BECOMES READY (after API confirms)
        if (status === 'ready' && targetOrder) {
          try {
            // Get waiter assignments and tables from API (not localStorage)
            const [assignmentsResponse, tablesResponse] = await Promise.all([
              axios.get(API_ENDPOINTS.waiterAssignments),
              axios.get(API_ENDPOINTS.tables)
            ]);
            
            let assignedWaiterId: string | null = null;
            let resolvedTableId: string | null = null;
            const tableNumber = targetOrder.tableNumber;
            
            if (tableNumber && assignmentsResponse.data.success && tablesResponse.data.success) {
              const assignments = assignmentsResponse.data.data || [];
              const tables = tablesResponse.data.data || [];
              
              // Find table by number
              const table = tables.find((t: any) => 
                String(t.number) === String(tableNumber) || 
                t.number === tableNumber
              );
              
              if (table) {
                resolvedTableId = table.id || table._id;
                // Find waiter assigned to this table
                const assignment = assignments.find((a: any) => 
                  a.status === 'active' && 
                  a.tableIds && 
                  a.tableIds.includes(resolvedTableId)
                );
                assignedWaiterId = assignment?.waiterId;
              }
            }
            
            // Only create notification if waiter is assigned (prevent showing to everyone)
            if (assignedWaiterId) {
              const notification = {
                orderId: normalizedId,
                orderNumber: targetOrder.orderNumber,
                tableNumber: targetOrder.tableNumber,
                tableId: resolvedTableId || targetOrder.tableNumber,
                items: targetOrder.items.map(i => i.name).join(', '),
                itemCount: targetOrder.items.length,
                status: 'pending',
                waiterId: assignedWaiterId,
                type: 'order-ready'
              };
              
              const notificationResponse = await axios.post(`${API_ENDPOINTS.base}/waiter-notifications`, notification);
              if (notificationResponse.data.success) {
                console.log('🔔 [OrderContext] Created ready notification in MongoDB for waiter:', assignedWaiterId);
              }
            } else {
              console.warn('⚠️ [OrderContext] No waiter assigned to table', tableNumber, '- notification not created');
            }
          } catch (error) {
            console.error('❌ [OrderContext] Failed to create notification:', error);
          }
        }
        
        await fetchOrders();
        return;
      }
    } catch (error: any) {
      console.error('❌❌❌ [OrderContext] API update FAILED!');
      console.error('   - Error type:', error.constructor.name);
      console.error('   - Error message:', error.message);
      console.error('   - Error response:', error.response?.data);
      console.error('   - Error status:', error.response?.status);
      console.error('   - Full error:', error);
      
      // User-visible error feedback
      const errorMsg = error.response?.data?.error || error.message || 'Unknown error';
      alert(`❌ Error updating order status!\n\nError: ${errorMsg}\n\nOrder ID: ${normalizedId}\nTarget Status: ${status}`);
      throw error; // Propagate error instead of silently falling back
    }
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

  const getKitchenOrders = (kitchenId?: KitchenId) => {
    // Kitchen sees: pending, preparing, ready, completed (not paid)
    const kitchenOrdersList = orders.filter((order) =>
      ['pending', 'preparing', 'ready', 'completed'].includes(order.status)
    );
    
    // If kitchenId is specified, filter by assignedKitchen (default to kitchen1 for backward compatibility)
    if (kitchenId) {
      return kitchenOrdersList.filter((order) => (order.assignedKitchen || 'kitchen1') === kitchenId);
    }
    
    return kitchenOrdersList;
  };

  const useKitchen1Orders = () => {
    // Trigger server-side filtered fetch for kitchen1 on mount and poll
    useEffect(() => {
      fetchOrders('kitchen1');
      
      let interval: NodeJS.Timeout;
      let isTabVisible = true;
      
      const startPolling = () => {
        const pollInterval = isTabVisible ? 3000 : 15000;
        interval = setInterval(() => fetchOrders('kitchen1'), pollInterval);
      };
      
      const handleVisibilityChange = () => {
        isTabVisible = !document.hidden;
        clearInterval(interval);
        if (isTabVisible) {
          fetchOrders('kitchen1');
        }
        startPolling();
      };
      
      document.addEventListener('visibilitychange', handleVisibilityChange);
      startPolling();
      
      return () => {
        clearInterval(interval);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };
    }, []);
    
    return getKitchenOrders('kitchen1');
  };

  const useKitchen2Orders = () => {
    // Trigger server-side filtered fetch for kitchen2 on mount and poll
    useEffect(() => {
      fetchOrders('kitchen2');
      
      let interval: NodeJS.Timeout;
      let isTabVisible = true;
      
      const startPolling = () => {
        const pollInterval = isTabVisible ? 3000 : 15000;
        interval = setInterval(() => fetchOrders('kitchen2'), pollInterval);
      };
      
      const handleVisibilityChange = () => {
        isTabVisible = !document.hidden;
        clearInterval(interval);
        if (isTabVisible) {
          fetchOrders('kitchen2');
        }
        startPolling();
      };
      
      document.addEventListener('visibilitychange', handleVisibilityChange);
      startPolling();
      
      return () => {
        clearInterval(interval);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };
    }, []);
    
    return getKitchenOrders('kitchen2');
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
    useKitchen1Orders,
    useKitchen2Orders,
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
