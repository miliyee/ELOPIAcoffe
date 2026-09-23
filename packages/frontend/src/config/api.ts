// API Configuration
// Uses environment variable for production, falls back to localhost for development

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const API_ENDPOINTS = {
  // Health
  health: `${API_BASE_URL}/health`,
  
  // Auth
  login: `${API_BASE_URL}/api/login`,
  logout: `${API_BASE_URL}/api/logout`,
  
  // Users
  users: `${API_BASE_URL}/api/users`,
  
  // Tables
  tables: `${API_BASE_URL}/api/tables`,
  
  // Waiter Calls
  waiterCalls: `${API_BASE_URL}/api/waiter-calls`,
  
  // Menu
  menuItems: `${API_BASE_URL}/api/menu-items`,
  
  // Orders
  orders: `${API_BASE_URL}/api/orders`,
  
  // Kitchen
  kitchenOrders: `${API_BASE_URL}/api/kitchen/orders`,
  
  // Finance
  finance: `${API_BASE_URL}/api/finance`,
  financeSummary: `${API_BASE_URL}/api/finance/summary`,
  
  // Cashier
  cashier: `${API_BASE_URL}/api/cashier`,
  cashierPending: `${API_BASE_URL}/api/cashier/pending`,
  
  // Attendance
  attendance: `${API_BASE_URL}/api/attendance`,
  attendanceToday: `${API_BASE_URL}/api/attendance/today`,
  
  // Robots
  robots: `${API_BASE_URL}/api/robots`,
};

// Helper function to build API URLs
export const getApiUrl = (endpoint: string): string => {
  return `${API_BASE_URL}${endpoint}`;
};

console.log('🔌 API Configuration:', {
  baseUrl: API_BASE_URL,
  environment: import.meta.env.MODE,
});
