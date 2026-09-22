import React, { createContext, useContext, useState, useEffect } from 'react';

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  tableNumber?: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'pending' | 'preparing' | 'ready' | 'completed' | 'paid';
  priority: 'low' | 'medium' | 'high';
  createdAt: Date;
  createdBy: string; // waiter name
  notes?: string;
}

interface OrderContextType {
  orders: Order[];
  addOrder: (order: Order) => void;
  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  completeOrder: (orderId: string) => void;
  deleteOrder: (orderId: string) => void;
  clearPaidOrders: () => void;
  getOrdersByStatus: (status: Order['status']) => Order[];
  getKitchenOrders: () => Order[]; // orders for kitchen (pending, preparing, ready)
  getCashierOrders: () => Order[]; // orders for cashier (ready, completed but not paid)
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [orders, setOrders] = useState<Order[]>(() => {
    // Initialize state from localStorage immediately
    try {
      const saved = localStorage.getItem('restaurant-orders');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Convert date strings back to Date objects
        const ordersWithDates = parsed.map((order: any) => ({
          ...order,
          createdAt: new Date(order.createdAt),
        }));
        
        // AGGRESSIVE FIX: Remove old ready/completed orders (older than 1 hour)
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        const filteredOrders = ordersWithDates.filter((order: Order) => {
          // Keep pending/preparing orders regardless of age
          if (order.status === 'pending' || order.status === 'preparing') {
            return true;
          }
          // Remove ready/completed/paid orders older than 1 hour
          if (order.createdAt < oneHourAgo && (order.status === 'ready' || order.status === 'completed' || order.status === 'paid')) {
            console.log('[OrderContext] 🧹 REMOVING OLD ORDER:', order.orderNumber, order.status, order.createdAt);
            return false;
          }
          return true;
        });
        
        console.log('[OrderContext] Initialized from localStorage:', filteredOrders.length, 'orders (removed', ordersWithDates.length - filteredOrders.length, 'old orders)');
        
        // Save cleaned orders back to localStorage
        if (filteredOrders.length !== ordersWithDates.length) {
          localStorage.setItem('restaurant-orders', JSON.stringify(filteredOrders));
        }
        
        return filteredOrders;
      }
    } catch (error) {
      console.error('[OrderContext] Error initializing from localStorage:', error);
    }
    console.log('[OrderContext] Initialized with empty array');
    return [];
  });

  // Save orders to localStorage whenever they change
  useEffect(() => {
    console.log('[OrderContext] Saving to localStorage:', orders.length, 'orders');
    localStorage.setItem('restaurant-orders', JSON.stringify(orders));
  }, [orders]);

  // AGGRESSIVE: Poll localStorage every 500ms for changes
  useEffect(() => {
    const pollInterval = setInterval(() => {
      try {
        const saved = localStorage.getItem('restaurant-orders');
        if (saved) {
          const parsed = JSON.parse(saved);
          const ordersWithDates = parsed.map((order: any) => ({
            ...order,
            createdAt: new Date(order.createdAt),
          }));
          
          // Only update if the data actually changed
          if (JSON.stringify(ordersWithDates) !== JSON.stringify(orders)) {
            console.log('[OrderContext] 🔄 POLLING: Orders changed, updating...', ordersWithDates.length);
            setOrders(ordersWithDates);
          }
        }
      } catch (error) {
        console.error('[OrderContext] Error polling localStorage:', error);
      }
    }, 500); // Poll every 500ms
    
    return () => clearInterval(pollInterval);
  }, [orders]);

  // STABLE: Listen for localStorage changes from other tabs/pages ONLY
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      // Only sync if the change came from ANOTHER window/tab
      if (e.key === 'restaurant-orders' && e.newValue && e.storageArea === localStorage) {
        try {
          const parsed = JSON.parse(e.newValue);
          const ordersWithDates = parsed.map((order: any) => ({
            ...order,
            createdAt: new Date(order.createdAt),
          }));
          console.log('[OrderContext] 🔄 STORAGE EVENT: Syncing from another tab:', ordersWithDates.length, 'orders');
          setOrders(ordersWithDates);
        } catch (error) {
          console.error('[OrderContext] Error syncing from storage event:', error);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const addOrder = (order: Order) => {
    console.log('[OrderContext] Adding order:', order);
    setOrders((prev) => [...prev, order]);
  };

  const updateOrderStatus = (orderId: string, status: Order['status']) => {
    console.log('[OrderContext] Updating order status:', orderId, status);
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, status } : order
      )
    );
  };

  const completeOrder = (orderId: string) => {
    console.log('[OrderContext] Completing order:', orderId);
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, status: 'completed' } : order
      )
    );
  };

  const deleteOrder = (orderId: string) => {
    console.log('[OrderContext] Deleting order:', orderId);
    setOrders((prev) => prev.filter((order) => order.id !== orderId));
  };

  const clearPaidOrders = () => {
    console.log('[OrderContext] Clearing all paid orders');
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
