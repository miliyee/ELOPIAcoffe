import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  quantity: number;
  price: number;
  notes?: string;
}

export interface Order {
  id: string;
  tableId: string;
  items: OrderItem[];
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'paid';
  totalAmount: number;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
  paymentMethod?: string;
  vat?: number;
  notes?: string;
}

interface OrderState {
  orders: Order[];
  currentOrder: Order | null;
  
  createOrder: (tableId: string, items: OrderItem[]) => Order;
  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  addItemToOrder: (orderId: string, item: OrderItem) => void;
  removeItemFromOrder: (orderId: string, itemId: string) => void;
  getOrdersByStatus: (status: Order['status']) => Order[];
  getOrdersByTable: (tableId: string) => Order[];
  completeOrder: (orderId: string, paymentMethod: string, vat: number) => void;
  loadOrders: () => Promise<void>;
}

const SAMPLE_ORDERS: Order[] = [
  {
    id: 'order-1',
    tableId: 'table-1',
    items: [
      { id: 'item-1', menuItemId: 'menu-1', name: 'Injera', quantity: 2, price: 50 },
      { id: 'item-2', menuItemId: 'menu-2', name: 'Doro Wot', quantity: 1, price: 120 },
    ],
    status: 'pending',
    totalAmount: 220,
    createdAt: new Date(Date.now() - 10 * 60000),
    updatedAt: new Date(Date.now() - 10 * 60000),
  },
];

export const useOrderStore = create<OrderState>()((set, get) => ({
  orders: SAMPLE_ORDERS,
  currentOrder: null,

  createOrder: (tableId: string, items: OrderItem[]) => {
    const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const now = new Date();
    const newOrder: Order = {
      id: `order-${Date.now()}`,
      tableId,
      items,
      status: 'pending',
      totalAmount,
      createdAt: now,
      updatedAt: now,
    };

    set((state) => {
      const updated = [...state.orders, newOrder];
      AsyncStorage.setItem('orders', JSON.stringify(updated));
      return { orders: updated, currentOrder: newOrder };
    });

    return newOrder;
  },

  updateOrderStatus: (orderId: string, status: Order['status']) => {
    set((state) => {
      const updated = state.orders.map((order) => {
        if (order.id === orderId) {
          return {
            ...order,
            status,
            updatedAt: new Date(),
            completedAt: status === 'delivered' ? new Date() : order.completedAt,
          };
        }
        return order;
      });
      AsyncStorage.setItem('orders', JSON.stringify(updated));
      return { orders: updated };
    });
  },

  addItemToOrder: (orderId: string, item: OrderItem) => {
    set((state) => {
      const updated = state.orders.map((order) => {
        if (order.id === orderId) {
          const existingItem = order.items.find((i) => i.menuItemId === item.menuItemId);
          let items: OrderItem[];

          if (existingItem) {
            items = order.items.map((i) =>
              i.id === existingItem.id ? { ...i, quantity: i.quantity + item.quantity } : i
            );
          } else {
            items = [...order.items, item];
          }

          const totalAmount = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
          return { ...order, items, totalAmount, updatedAt: new Date() };
        }
        return order;
      });
      AsyncStorage.setItem('orders', JSON.stringify(updated));
      return { orders: updated };
    });
  },

  removeItemFromOrder: (orderId: string, itemId: string) => {
    set((state) => {
      const updated = state.orders.map((order) => {
        if (order.id === orderId) {
          const items = order.items.filter((i) => i.id !== itemId);
          const totalAmount = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
          return { ...order, items, totalAmount, updatedAt: new Date() };
        }
        return order;
      });
      AsyncStorage.setItem('orders', JSON.stringify(updated));
      return { orders: updated };
    });
  },

  getOrdersByStatus: (status: Order['status']) => {
    return get().orders.filter((order) => order.status === status);
  },

  getOrdersByTable: (tableId: string) => {
    return get().orders.filter((order) => order.tableId === tableId);
  },

  completeOrder: (orderId: string, paymentMethod: string, vat: number) => {
    set((state) => {
      const updated = state.orders.map((order) => {
        if (order.id === orderId) {
          return {
            ...order,
            status: 'paid',
            paymentMethod,
            vat,
            updatedAt: new Date(),
            completedAt: new Date(),
          };
        }
        return order;
      });
      AsyncStorage.setItem('orders', JSON.stringify(updated));
      return { orders: updated };
    });
  },

  loadOrders: async () => {
    try {
      const stored = await AsyncStorage.getItem('orders');
      if (stored) {
        const orders = JSON.parse(stored).map((o: any) => ({
          ...o,
          createdAt: new Date(o.createdAt),
          updatedAt: new Date(o.updatedAt),
          completedAt: o.completedAt ? new Date(o.completedAt) : undefined,
        }));
        set({ orders });
      }
    } catch (error) {
      console.error('Error loading orders:', error);
    }
  },
}));
