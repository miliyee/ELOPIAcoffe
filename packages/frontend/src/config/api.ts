// API Configuration
// Automatically uses the correct API URL based on environment

// ULTRA AGGRESSIVE FIX: Force production URL detection
const isProductionDomain = 
  typeof window !== 'undefined' && 
  (window.location.hostname.includes('render.com') ||
   window.location.hostname.includes('netlify.app') ||
   window.location.hostname.includes('vercel.app') ||
   (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'));

const productionAPIURL = 'https://elopiacoffe.onrender.com';
const developmentAPIURL = 'http://localhost:3001';

// FORCE production URL if on production domain
export const API_BASE_URL = isProductionDomain 
  ? productionAPIURL 
  : (import.meta.env.VITE_API_URL || developmentAPIURL);

export const SOCKET_URL = isProductionDomain 
  ? productionAPIURL 
  : (import.meta.env.VITE_SOCKET_URL || developmentAPIURL);

// API Endpoints
export const API_ENDPOINTS = {
  base: API_BASE_URL,
  
  // Tables
  tables: `${API_BASE_URL}/api/tables`,
  tableById: (id: string) => `${API_BASE_URL}/api/tables/${id}`,
  
  // Waiter Calls
  waiterCalls: `${API_BASE_URL}/api/waiter-calls`,
  waiterCallById: (id: string) => `${API_BASE_URL}/api/waiter-calls/${id}`,
  
  // Users
  users: `${API_BASE_URL}/api/users`,
  userById: (id: string) => `${API_BASE_URL}/api/users/${id}`,
  
  // Menu
  menuItems: `${API_BASE_URL}/api/menu-items`,
  menuItemById: (id: string) => `${API_BASE_URL}/api/menu-items/${id}`,
  
  // Orders
  orders: `${API_BASE_URL}/api/orders`,
  orderById: (id: string) => `${API_BASE_URL}/api/orders/${id}`,
  
  // Kitchen
  kitchenOrders: `${API_BASE_URL}/api/kitchen/orders`,
  
  // Finance
  financeSummary: `${API_BASE_URL}/api/finance/summary`,
  financeTransactions: `${API_BASE_URL}/api/finance/transactions`,
  financeAnalytics: (period: string) => `${API_BASE_URL}/api/finance/analytics?period=${period}`,
  
  // Expenses
  expenses: `${API_BASE_URL}/api/expenses`,
  expenseById: (id: string) => `${API_BASE_URL}/api/expenses/${id}`,
  expenseApprove: (id: string) => `${API_BASE_URL}/api/expenses/${id}/approve`,
  expenseReject: (id: string) => `${API_BASE_URL}/api/expenses/${id}/reject`,
  expenseSummary: `${API_BASE_URL}/api/expenses/summary`,
  
  // Waiter Assignments
  waiterAssignments: `${API_BASE_URL}/api/waiter-assignments`,
  waiterAssignmentById: (id: string) => `${API_BASE_URL}/api/waiter-assignments/${id}`,
  
  // Customer Feedback
  customerFeedback: `${API_BASE_URL}/api/customer-feedback`,
  customerFeedbackById: (id: string) => `${API_BASE_URL}/api/customer-feedback/${id}`,
  customerFeedbackStats: `${API_BASE_URL}/api/customer-feedback/stats`,
  
  // Settings
  settings: `${API_BASE_URL}/api/settings`,
  settingByKey: (key: string) => `${API_BASE_URL}/api/settings/${key}`,
  
  // Notifications
  notifications: `${API_BASE_URL}/api/notifications`,
  notificationById: (id: string) => `${API_BASE_URL}/api/notifications/${id}`,
  notificationRead: (id: string) => `${API_BASE_URL}/api/notifications/${id}/read`,
  notificationDismiss: (id: string) => `${API_BASE_URL}/api/notifications/${id}/dismiss`,
  
  // Waiter Notifications
  waiterNotifications: `${API_BASE_URL}/api/waiter-notifications`,
  
  // Cashier
  cashierPending: `${API_BASE_URL}/api/cashier/pending`,
  
  // Attendance
  attendance: `${API_BASE_URL}/api/attendance`,
  attendanceToday: `${API_BASE_URL}/api/attendance/today`,
  
  // Robots
  robots: `${API_BASE_URL}/api/robots`,
  
  // Dashboard
  dashboard: `${API_BASE_URL}/api/dashboard`,
  dashboardSummary: `${API_BASE_URL}/api/dashboard/summary`,
  
  // Auth
  login: `${API_BASE_URL}/api/auth/login`,
  register: `${API_BASE_URL}/api/auth/register`,
  logout: `${API_BASE_URL}/api/auth/logout`,
};

// Log API configuration for debugging
console.log('═══════════════════════════════════════════');
console.log('🌐 ELOPIA API CONFIGURATION');
console.log('═══════════════════════════════════════════');
console.log('Base URL:', API_BASE_URL);
console.log('Socket URL:', SOCKET_URL);
console.log('Environment:', import.meta.env.MODE);
console.log('VITE_API_URL:', import.meta.env.VITE_API_URL);
console.log('Window Location:', window.location.origin);
console.log('═══════════════════════════════════════════');

// CRITICAL: Alert if using localhost in production
if (API_BASE_URL.includes('localhost') && window.location.hostname !== 'localhost') {
  console.error('🚨 CRITICAL ERROR: App is deployed but using localhost API!');
  console.error('🚨 This will cause cross-device sync to fail!');
  console.error('🚨 Expected API URL: https://elopiacoffe.onrender.com');
  console.error('🚨 Actual API URL:', API_BASE_URL);
}
