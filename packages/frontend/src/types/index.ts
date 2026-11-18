// Auth types
export type UserRole = 'admin' | 'waiter' | 'kitchen' | 'public' | 'host' | 'finance' | 'robot_operator';
export type UserStatus = 'active' | 'inactive' | 'suspended';

export interface User {
  id: string;
  _id?: string; // MongoDB _id field from server
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  status: UserStatus;
  restaurantId: string;
  branchId?: string;
  username?: string; // For backward compatibility
  assignedKitchen?: 'kitchen1' | 'kitchen2'; // Kitchen assignment
  assigned_kitchen?: 'kitchen1' | 'kitchen2'; // Backend snake_case format
}

export interface AuthToken {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

// Restaurant types
export interface Restaurant {
  id: string;
  name: string;
  logo?: string;
  currency: string;
  timezone: string;
}

export interface Branch {
  id: string;
  restaurantId: string;
  name: string;
  address: string;
  phone?: string;
}

// Table types
export type TableStatus =
  | 'available'
  | 'occupied'
  | 'waiting_for_waiter'
  | 'ordering'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'payment_pending'
  | 'completed';

export interface Table {
  id: string;
  tableNumber: string;
  capacity: number;
  status: TableStatus;
  assignedWaiterId?: string;
  waiterName?: string;
}

// Menu types
export interface MenuCategory {
  id: string;
  name: string;
  description?: string;
  displayOrder: number;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description?: string;
  price: number;
  taxRate: number;
  preparationTime: number;
  imageUrl?: string;
  isAvailable: boolean;
  displayOrder: number;
}

export interface MenuVariant {
  id: string;
  menuItemId: string;
  name: string;
  priceModifier: number;
}

export interface MenuAddOn {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  isRequired: boolean;
}

// Order types
export type OrderStatus =
  | 'draft'
  | 'submitted'
  | 'received'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'payment_pending'
  | 'completed'
  | 'cancelled';

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  quantity: number;
  unitPrice: number;
  variantId?: string;
  addOns: string[];
  specialInstructions?: string;
  subtotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  tableId: string;
  waiterId: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  discount: number;
  serviceCharge: number;
  total: number;
  notes?: string;
  createdAt: string;
  submittedAt?: string;
  completedAt?: string;
}

// Payment types
export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'mobile_payment' | 'other';
export type PaymentStatus = 'pending' | 'approved' | 'rejected' | 'refunded';

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  reference?: string;
  createdAt: string;
}

// Notification types
export type NotificationType =
  | 'waiter_call'
  | 'robot_request'
  | 'order_received'
  | 'order_ready'
  | 'payment_approval'
  | 'kitchen_update'
  | 'feedback_received';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
  read: boolean;
  createdAt: string;
}

// Feedback types
export interface Feedback {
  id: string;
  orderId: string;
  rating: number;
  comment?: string;
  foodRating: number;
  serviceRating: number;
  isAnonymous: boolean;
  createdAt: string;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  timestamp: string;
}
