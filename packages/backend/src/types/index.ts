// User and Authentication Types
export enum UserRole {
  ADMIN = 'admin',
  WAITER = 'waiter',
  HOST = 'host',
  KITCHEN = 'kitchen',
  FINANCE = 'finance',
  ROBOT_OPERATOR = 'robot_operator'
}

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended'
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  status: UserStatus;
  restaurantId: string;
  branchId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthToken {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  restaurantId: string;
  branchId?: string;
}

// Restaurant and Branch Types
export interface Restaurant {
  id: string;
  name: string;
  logo: string;
  currency: string;
  timezone: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Branch {
  id: string;
  restaurantId: string;
  name: string;
  address: string;
  phone?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Table Types
export enum TableStatus {
  AVAILABLE = 'available',
  OCCUPIED = 'occupied',
  WAITING_FOR_WAITER = 'waiting_for_waiter',
  ORDERING = 'ordering',
  PREPARING = 'preparing',
  READY = 'ready',
  SERVED = 'served',
  PAYMENT_PENDING = 'payment_pending',
  COMPLETED = 'completed'
}

export interface Table {
  id: string;
  restaurantId: string;
  branchId: string;
  tableNumber: string;
  capacity: number;
  status: TableStatus;
  assignedWaiterId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface QRCode {
  id: string;
  tableId: string;
  code: string;
  url: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TableSession {
  id: string;
  tableId: string;
  customerId?: string;
  startTime: Date;
  endTime?: Date;
  createdAt: Date;
}

// Menu Types
export interface MenuCategory {
  id: string;
  restaurantId: string;
  name: string;
  description?: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  restaurantId: string;
  name: string;
  description?: string;
  sku?: string;
  price: number;
  taxRate: number;
  preparationTime: number; // in minutes
  imageUrl?: string;
  isAvailable: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface MenuVariant {
  id: string;
  menuItemId: string;
  name: string;
  priceModifier: number;
  createdAt: Date;
}

export interface MenuAddOn {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  isRequired: boolean;
  createdAt: Date;
}

// Order Types
export enum OrderStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
  RECEIVED = 'received',
  ACCEPTED = 'accepted',
  PREPARING = 'preparing',
  READY = 'ready',
  SERVED = 'served',
  PAYMENT_PENDING = 'payment_pending',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export interface Order {
  id: string;
  orderNumber: string;
  restaurantId: string;
  branchId: string;
  tableId: string;
  tableSessionId: string;
  waiterId: string;
  hostId?: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  discount: number;
  serviceCharge: number;
  total: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  submittedAt?: Date;
  completedAt?: Date;
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  quantity: number;
  unitPrice: number;
  variantId?: string;
  addOns: string[]; // array of addOn ids
  specialInstructions?: string;
  subtotal: number;
  createdAt: Date;
}

export interface OrderStatusHistory {
  id: string;
  orderId: string;
  status: OrderStatus;
  changedBy: string;
  changedAt: Date;
  metadata?: Record<string, any>;
}

// Kitchen Types
export enum KitchenTicketStatus {
  NEW = 'new',
  ACCEPTED = 'accepted',
  PREPARING = 'preparing',
  DELAYED = 'delayed',
  READY = 'ready',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export interface KitchenTicket {
  id: string;
  orderId: string;
  status: KitchenTicketStatus;
  receivedAt: Date;
  acceptedAt?: Date;
  estimatedCompletionTime?: Date;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Request Types
export enum WaiterRequestStatus {
  REQUESTED = 'requested',
  NOTIFIED = 'notified',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export interface WaiterRequest {
  id: string;
  tableId: string;
  waiterId: string;
  status: WaiterRequestStatus;
  requestType: 'assistance' | 'payment' | 'service';
  notes?: string;
  requestedAt: Date;
  completedAt?: Date;
  createdAt: Date;
}

export enum RobotRequestStatus {
  REQUESTED = 'requested',
  ACCEPTED = 'accepted',
  DISPATCHED = 'dispatched',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export interface RobotRequest {
  id: string;
  tableId: string;
  status: RobotRequestStatus;
  robotId?: string;
  notes?: string;
  requestedAt: Date;
  completedAt?: Date;
  createdAt: Date;
}

// Payment Types
export enum PaymentMethod {
  CASH = 'cash',
  CARD = 'card',
  BANK_TRANSFER = 'bank_transfer',
  MOBILE_PAYMENT = 'mobile_payment',
  OTHER = 'other'
}

export enum PaymentStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  REFUNDED = 'refunded'
}

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  approvedBy?: string;
  approvedAt?: Date;
  reference?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentTransaction {
  id: string;
  paymentId: string;
  type: 'charge' | 'refund';
  amount: number;
  status: PaymentStatus;
  processedAt: Date;
  reference?: string;
  createdAt: Date;
}

// Notification Types
export enum NotificationType {
  WAITER_CALL = 'waiter_call',
  ROBOT_REQUEST = 'robot_request',
  ORDER_RECEIVED = 'order_received',
  ORDER_READY = 'order_ready',
  PAYMENT_APPROVAL = 'payment_approval',
  KITCHEN_UPDATE = 'kitchen_update',
  FEEDBACK_RECEIVED = 'feedback_received'
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
  read: boolean;
  createdAt: Date;
}

// Feedback Types
export interface Feedback {
  id: string;
  orderId: string;
  tableId?: string;
  rating: number;
  comment?: string;
  foodRating: number;
  serviceRating: number;
  isAnonymous: boolean;
  createdAt: Date;
}

// Audit Log Types
export enum AuditAction {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LOGIN = 'login',
  LOGOUT = 'logout',
  APPROVE = 'approve',
  REJECT = 'reject',
  COMPLETE = 'complete',
  CANCEL = 'cancel'
}

export interface AuditLog {
  id: string;
  userId: string;
  action: AuditAction;
  entity: string;
  entityId: string;
  changes?: Record<string, any>;
  metadata?: Record<string, any>;
  createdAt: Date;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  timestamp: Date;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  offset?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
