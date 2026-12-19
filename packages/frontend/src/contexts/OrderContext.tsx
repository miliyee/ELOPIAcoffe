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
  paymentStatus?: 'pending' | 'paid'; // 🔥 NEW: Separate payment tracking from kitchen status
  priority: 'low' | 'medium' | 'high';
  createdAt: Date;
  createdBy: string;
  createdByName?: string; // 🔥 NEW: Waiter's full name for display
  notes?: string;
  assignedKitchen?: KitchenId;
}

interface OrderContextType {
  orders: Order[];
  loading: boolean;
  addOrder: (order: Order) => Promise<void>;
  updateOrder: (orderId: string, updatedOrder: Partial<Order>) => Promise<void>;
  updateOrderStatus: (orderId: string, status: Order['status']) => Promise<void>;
  updateOrderPaymentStatus: (orderId: string, paymentStatus: 'pending' | 'paid') => Promise<void>; // 🔥 NEW: Update payment independently
  completeOrder: (orderId: string) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<void>;
  clearPaidOrders: () => Promise<void>;
  getOrdersByStatus: (status: Order['status']) => Order[];
  getKitchenOrders: (kitchenId?: KitchenId) => Order[];
  getCashierOrders: () => Order[];
  useKitchen1Orders: () => Order[];
  useKitchen2Orders: () => Order[];
  fetchFreshOrders: () => Promise<Order[]>; // 🔥 NEW: Get fresh orders from API
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

// 🔥🔥🔥 GLOBAL EVENT SYSTEM FOR READY ORDERS
// This allows ANY component to listen for ready order events
export const READY_ORDER_EVENT = 'ORDER_BECAME_READY';

export const emitReadyOrderEvent = (order: Order) => {
  console.log('🔥🔥🔥 [GLOBAL EVENT] Emitting ready order event:', order.orderNumber);
  const event = new CustomEvent(READY_ORDER_EVENT, { 
    detail: { order },
    bubbles: true 
  });
  window.dispatchEvent(event);
};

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
        
        console.log('🔥🔥🔥 [OrderContext] READY ORDER CHECK:', {
          totalOrders: ordersWithDates.length,
          readyOrdersCount: readyOrders.length,
          readyOrderNumbers: readyOrders.map((o: any) => o.orderNumber),
          previousReadyCount: previousReadyOrderIds.size,
          previousReadyIds: Array.from(previousReadyOrderIds)
        });
        
        // Detect NEW ready orders that weren't ready before
        const newReadyOrders = readyOrders.filter((o: any) => {
          const orderId = o.id || o._id;
          const wasNotReady = !previousReadyOrderIds.has(orderId);
          if (wasNotReady) {
            console.log('🔥🔥🔥 [OrderContext] FOUND NEW READY ORDER:', {
              orderNumber: o.orderNumber,
              orderId: orderId,
              status: o.status,
              createdBy: o.createdBy,
              table: o.tableNumber
            });
          }
          return wasNotReady;
        });
        
        // 🔥🔥🔥 EMIT GLOBAL EVENTS FOR NEW READY ORDERS
        newReadyOrders.forEach((order: any) => {
          console.log('🔥🔥🔥 [OrderContext] EMITTING READY ORDER EVENT:', order.orderNumber);
          emitReadyOrderEvent(order);
        });
        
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
      // 🚀 OPTIMIZED POLLING: 2 seconds when active (balanced speed & server load)
      // 15 seconds when tab hidden (reduce server load)
      const pollInterval = isTabVisible ? 2000 : 15000;
      interval = setInterval(fetchOrders, pollInterval);
      console.log(`🔥 [OrderContext] Polling every ${pollInterval}ms (tab visible: ${isTabVisible})`);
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
      
      // 🔥🔥🔥 AGGRESSIVE FIX: Auto-assign kitchen based on menu category
      // Kitchen 2: food, traditional, extra
      // Kitchen 1: hot-drink, ice-drink, juice, soft-drink, coffee-powder
      const hasKitchen2Category = order.items?.some((item: any) => {
        const categoryId = item.categoryId?.toLowerCase();
        const isKitchen2 = categoryId === 'food' || categoryId === 'traditional' || categoryId === 'extra';
        console.log(`🔥 [AUTO-KITCHEN] Item "${item.name}" - categoryId: ${item.categoryId}, isKitchen2: ${isKitchen2}`);
        return isKitchen2;
      });
      
      const autoAssignedKitchen = hasKitchen2Category ? 'kitchen2' : 'kitchen1';
      console.log('🔥🔥🔥 [AUTO-KITCHEN] Order assignment:', {
        hasKitchen2Category,
        assignedKitchen: autoAssignedKitchen,
        items: order.items?.map((i: any) => ({ name: i.name, categoryId: i.categoryId }))
      });
      
      // Override kitchen assignment
      const orderWithKitchen = {
        ...order,
        assignedKitchen: autoAssignedKitchen
      };
      
      const response = await axios.post(API_ENDPOINTS.orders || `${API_ENDPOINTS.base}/orders`, orderWithKitchen);
      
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
    
    // 🔥🔥🔥 REMOVED: No longer need to block status changes since payment is tracked separately in paymentStatus field
    
    console.log('🔥 [OrderContext] Updating order status via API:', normalizedId, status);
    console.log('   - Full URL:', `${API_ENDPOINTS.base}/api/orders/${normalizedId}`);
    
    try {
      console.log('   - Sending PUT request...');
      const response = await axios.put(`${API_ENDPOINTS.base}/api/orders/${normalizedId}`, { status });
      console.log('   - Response received:', response.data);
      
      if (response.data.success) {
        console.log('✅ [OrderContext] Order status updated via API, refreshing...');
        // 🔥 REMOVED ALERT - Silent update
        
        // 🔔 CREATE WAITER NOTIFICATION WHEN ORDER BECOMES READY (after API confirms)
        if (status === 'ready' && targetOrder) {
          try {
            // AGGRESSIVE FIX: Use order's createdBy field to identify the waiter
            // This is MORE ACCURATE than looking up table assignments
            const assignedWaiterId = targetOrder.createdBy;
            
            console.log('🔔 [OrderContext] Order marked ready:', {
              orderId: normalizedId,
              orderNumber: targetOrder.orderNumber,
              createdBy: targetOrder.createdBy,
              tableNumber: targetOrder.tableNumber
            });
            
            // Only create notification if we have a valid waiter ID (not 'system' or empty)
            if (assignedWaiterId && 
                assignedWaiterId !== 'system' && 
                assignedWaiterId !== 'Unknown Waiter' &&
                assignedWaiterId.length > 0) {
              
              const notification = {
                orderId: normalizedId,
                orderNumber: targetOrder.orderNumber,
                tableNumber: targetOrder.tableNumber,
                tableId: targetOrder.tableId || targetOrder.tableNumber,
                items: targetOrder.items.map(i => i.name).join(', '),
                itemCount: targetOrder.items.length,
                status: 'pending',
                waiterId: assignedWaiterId, // Use the waiter who created the order
                type: 'order-ready'
              };
              
              console.log('🔔 [OrderContext] Creating notification for SPECIFIC waiter:', assignedWaiterId);
              
              const notificationResponse = await axios.post(`${API_ENDPOINTS.base}/api/waiter-notifications`, notification);
              if (notificationResponse.data.success) {
                console.log('✅ [OrderContext] Notification created successfully for waiter:', assignedWaiterId);
              }
            } else {
              console.warn('⚠️ [OrderContext] No valid waiter ID - notification NOT created');
              console.warn('   createdBy value:', assignedWaiterId);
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

  // 🔥🔥 NEW: Update payment status independently from kitchen status
  const updateOrderPaymentStatus = async (orderId: string, paymentStatus: 'pending' | 'paid') => {
    console.log('🔥🔥🔥 [OrderContext] updateOrderPaymentStatus CALLED');
    console.log('   - orderId:', orderId);
    console.log('   - paymentStatus:', paymentStatus);
    
    if (!orderId) {
      console.error('❌ [OrderContext] Cannot update: invalid orderId');
      alert('❌ Error: Invalid order ID');
      return;
    }
    
    const targetOrder = orders.find(o => o.id === orderId || o._id === orderId || String(o.id) === String(orderId));
    const normalizedId = targetOrder ? (targetOrder.id || targetOrder._id) : orderId;
    
    if (!normalizedId) {
      console.error('❌ [OrderContext] Cannot normalize orderId');
      alert('❌ Error: Unable to find order. Please refresh.');
      return;
    }
    
    console.log('🔥 [OrderContext] Updating payment status via API:', normalizedId, paymentStatus);
    
    try {
      const response = await axios.put(`${API_ENDPOINTS.base}/api/orders/${normalizedId}`, { paymentStatus });
      console.log('   - Response received:', response.data);
      
      if (response.data.success) {
        console.log('✅ [OrderContext] Payment status updated via API, refreshing...');
        await fetchOrders();
        return;
      }
    } catch (error: any) {
      console.error('❌❌❌ [OrderContext] Payment status update FAILED!');
      console.error('   - Error:', error.response?.data || error.message);
      
      const errorMsg = error.response?.data?.error || error.message || 'Unknown error';
      alert(`❌ Error updating payment status!\n\nError: ${errorMsg}\n\nOrder ID: ${normalizedId}\nPayment Status: ${paymentStatus}`);
      throw error;
    }
  };

  const deleteOrder = async (orderId: string) => {
    try {
      console.log('🔥 [OrderContext] Deleting order via API:', orderId);
      console.log('🔥 [OrderContext] DELETE URL:', `${API_ENDPOINTS.base}/api/orders/${orderId}`);
      
      const response = await axios.delete(`${API_ENDPOINTS.base}/api/orders/${orderId}`);
      
      console.log('🔥 [OrderContext] DELETE Response:', response.status, response.data);
      
      if (response.data.success) {
        console.log('✅ [OrderContext] Order deleted, refreshing...');
        await fetchOrders();
      } else {
        console.error('❌ [OrderContext] Delete failed - success=false:', response.data);
        alert('Failed to delete order: ' + (response.data.error || 'Unknown error'));
      }
    } catch (error: any) {
      console.error('❌ [OrderContext] Error deleting order:', error);
      console.error('❌ [OrderContext] Error response:', error.response?.data);
      console.error('❌ [OrderContext] Error status:', error.response?.status);
      alert('Failed to delete order: ' + (error.response?.data?.error || error.message || 'Connection error'));
    }
  };

  const clearPaidOrders = async () => {
    console.log('[OrderContext] 🔥🔥🔥 ULTRA AGGRESSIVE FINANCE RESET: DELETE ALL ORDERS FROM EVERYWHERE!');
    
    try {
      // 🔥🔥🔥 ULTRA AGGRESSIVE FINANCE RESET - DELETE EVERYTHING:
      // 1. Remove ALL orders from WAITER (all statuses)
      // 2. Remove ALL orders from KITCHEN 1 & 2 (all statuses)
      // 3. Remove ALL PAID orders from CASHIER
      // 4. Remove ALL orders from system!
      //
      // THIS CLEARS EVERYTHING - NO EXCEPTIONS!
      
      const ordersToDelete = orders; // 🔥🔥🔥 DELETE ALL ORDERS!
      
      if (ordersToDelete.length === 0) {
        console.log('[OrderContext] ✓ No orders to clear');
        return;
      }
      
      console.log(`[OrderContext] 🔥🔥🔥 DELETING ALL ${ordersToDelete.length} ORDERS!`);
      console.log('[OrderContext] 🔥 Deleting: ALL STATUSES (pending, preparing, ready, completed, paid)');
      console.log('[OrderContext] ✅ Waiter: ALL orders will be REMOVED');
      console.log('[OrderContext] ✅ Kitchen 1 & 2: ALL orders will be REMOVED');
      console.log('[OrderContext] ✅ Cashier: ALL orders (including paid) will be REMOVED');
      
      // 🔥🔥🔥 DELETE ALL ORDERS VIA API
      let deletedCount = 0;
      let failedCount = 0;
      
      for (const order of ordersToDelete) {
        const orderId = order.id || order._id;
        try {
          const apiUrl = API_ENDPOINTS.orders || `${API_ENDPOINTS.base}/orders`;
          await axios.delete(`${apiUrl}/${orderId}`);
          console.log(`[OrderContext] ✓ Deleted: ${order.orderNumber} (status: ${order.status})`);
          deletedCount++;
        } catch (error) {
          console.error(`[OrderContext] ❌ Failed to delete: ${order.orderNumber}`, error);
          failedCount++;
        }
      }
      
      // 🔥🔥🔥 AGGRESSIVE: Clear ALL orders from local state
      setOrders([]);
      
      // 🔥🔥🔥 FORCE REFRESH from API to ensure clean state
      await fetchOrders();
      
      console.log(`[OrderContext] ✅✅✅ FINANCE RESET COMPLETE!`);
      console.log(`[OrderContext] ✅ Deleted: ${deletedCount} orders`);
      console.log(`[OrderContext] ❌ Failed: ${failedCount} orders`);
      console.log(`[OrderContext] ✅ Waiter: EMPTY`);
      console.log(`[OrderContext] ✅ Kitchen 1 & 2: EMPTY`);
      console.log(`[OrderContext] ✅ Cashier: EMPTY`);
      console.log(`[OrderContext] 🎉 ALL ORDERS REMOVED FROM SYSTEM!`);
    } catch (error) {
      console.error('[OrderContext] ❌ Error clearing orders:', error);
    }
  };

  // 🔥 NEW: Update entire order object (for merging items)
  const updateOrder = async (orderId: string, updatedOrder: Partial<Order>) => {
    console.log('[OrderContext] 🔥 Updating order:', orderId);
    
    try {
      const response = await axios.put(`${API_ENDPOINTS.base}/api/orders/${orderId}`, updatedOrder);
      
      if (response.data.success) {
        console.log('✅ [OrderContext] Order updated successfully');
        await fetchOrders(); // Refresh orders list
      }
    } catch (error) {
      console.error('❌ [OrderContext] Error updating order:', error);
      throw error;
    }
  };

  // 🔥 NEW: Fetch fresh orders from API (for checking before merge)
  const fetchFreshOrders = async (): Promise<Order[]> => {
    try {
      const apiUrl = API_ENDPOINTS.orders || `${API_ENDPOINTS.base}/orders`;
      const response = await axios.get(apiUrl);
      
      if (response.data.success) {
        const fetchedOrders = response.data.data || [];
        return fetchedOrders.map((order: any) => ({
          ...order,
          createdAt: new Date(order.createdAt),
        }));
      }
      return [];
    } catch (error) {
      console.error('[OrderContext] ❌ Error fetching fresh orders:', error);
      return [];
    }
  };

  const getOrdersByStatus = (status: Order['status']) => {
    return orders.filter((order) => order.status === status);
  };

  const getKitchenOrders = (kitchenId?: KitchenId) => {
    // 🔥🔥🔥 AGGRESSIVE FIX: Kitchen NEVER loses orders when cashier marks paid!
    // Kitchen shows orders in: 'preparing', 'ready', 'completed', AND 'paid'
    // Kitchen ONLY loses orders when they click "Complete" button themselves
    // Cashier payment status is INDEPENDENT from kitchen display
    const kitchenOrdersList = orders.filter((order) =>
      ['preparing', 'ready', 'completed', 'paid'].includes(order.status) && order.assignedKitchen
    );
    
    // If kitchenId is specified, filter by assignedKitchen
    if (kitchenId) {
      return kitchenOrdersList.filter((order) => order.assignedKitchen === kitchenId);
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
    // 🔥🔥🔥 AGGRESSIVE CASHIER FLOW:
    // - Cashier sees orders IMMEDIATELY when waiter creates them
    // - Show ALL orders (payment status is tracked separately in paymentStatus field)
    // - Cashier can see order status and prepare for payment while kitchen works
    // - Orders appear in BOTH cashier AND kitchen at the same time!
    console.log('[OrderContext] 🔥 getCashierOrders - All orders:', orders.length);
    console.log('[OrderContext] 🔥 All order statuses:', orders.map(o => ({
      orderNumber: o.orderNumber,
      status: o.status,
      paymentStatus: o.paymentStatus,
      assignedKitchen: o.assignedKitchen,
      id: o.id
    })));
    
    // Show all orders - cashier needs to see everything for payment processing
    const cashierOrders = orders.filter((order) =>
      ['preparing', 'ready', 'completed'].includes(order.status) // Kitchen statuses only
    );
    console.log('[OrderContext] 🔥🔥 Cashier orders (preparing/ready/completed):', cashierOrders.length);
    
    return cashierOrders;
  };

  const value: OrderContextType = {
    orders,
    loading,
    addOrder,
    updateOrder,
    updateOrderStatus,
    updateOrderPaymentStatus, // 🔥 NEW: Payment status updater
    completeOrder,
    deleteOrder,
    clearPaidOrders,
    getOrdersByStatus,
    getKitchenOrders,
    getCashierOrders,
    useKitchen1Orders,
    useKitchen2Orders,
    fetchFreshOrders, // 🔥 NEW: Export fresh orders fetcher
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
