import axios, { AxiosInstance } from 'axios';
import { useAuthStore } from '../store/authStore';
import { API_BASE_URL } from '../config/api';

// Use configured API base URL from config
const API_URL = API_BASE_URL;

// SECURITY: No console logs in production
if (import.meta.env.DEV) {
  console.log('[API CONFIG] Development mode');
}

let api: AxiosInstance | null = null;

export const getApiClient = (): AxiosInstance => {
  if (!api) {
    api = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add auth interceptor
    api.interceptors.request.use((config) => {
      const token = useAuthStore.getState().accessToken;
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle token refresh
    api.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          const refreshToken = useAuthStore.getState().refreshToken;
          if (refreshToken) {
            try {
              const response = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
              const { accessToken, refreshToken: newRefreshToken } = response.data.data;

              useAuthStore.setState({ accessToken, refreshToken: newRefreshToken });

              originalRequest.headers.Authorization = `Bearer ${accessToken}`;
              return api!(originalRequest);
            } catch (refreshError) {
              useAuthStore.setState({ user: null, accessToken: null, refreshToken: null });
            }
          }
        }

        return Promise.reject(error);
      }
    );
  }

  return api;
};

// Auth API
export const authAPI = {
  login: (username: string, password: string) =>
    getApiClient().post('/api/auth/login', { username, password }),
  register: (data: any) =>
    getApiClient().post('/api/auth/register', data),
  refresh: (refreshToken: string) =>
    getApiClient().post('/api/auth/refresh', { refreshToken }),
  changePassword: (currentPassword: string, newPassword: string) =>
    getApiClient().post('/api/auth/change-password', { currentPassword, newPassword }),
  getMe: () => getApiClient().get('/api/auth/me'),
};

// Table API
export const tableAPI = {
  getByBranch: (branchId: string) =>
    getApiClient().get(`/api/tables/branch/${branchId}`),
  getByQRCode: (code: string) =>
    getApiClient().get(`/api/tables/qr/${code}`),
  getById: (tableId: string) =>
    getApiClient().get(`/api/tables/${tableId}`),
  create: (data: any) =>
    getApiClient().post('/api/tables', data),
  update: (tableId: string, data: any) =>
    getApiClient().put(`/api/tables/${tableId}`, data),
  assignWaiter: (tableId: string, waiterId: string) =>
    getApiClient().post(`/api/tables/${tableId}/assign-waiter`, { waiterId }),
};

// Menu API
export const menuAPI = {
  getCategories: (restaurantId: string) =>
    getApiClient().get(`/api/menu/categories/${restaurantId}`),
  getItemsByCategory: (categoryId: string) =>
    getApiClient().get(`/api/menu/items/category/${categoryId}`),
  getItemsByRestaurant: (restaurantId: string) =>
    getApiClient().get(`/api/menu/items/restaurant/${restaurantId}`),
  createCategory: (data: any) =>
    getApiClient().post('/api/menu/categories', data),
  createItem: (data: any) =>
    getApiClient().post('/api/menu/items', data),
  updateItem: (itemId: string, data: any) =>
    getApiClient().put(`/api/menu/items/${itemId}`, data),
};

// Order API
export const orderAPI = {
  create: (data: any) =>
    getApiClient().post('/api/orders', data),
  getById: (orderId: string) =>
    getApiClient().get(`/api/orders/${orderId}`),
  getByTable: (tableId: string) =>
    getApiClient().get(`/api/orders/table/${tableId}`),
  submit: (orderId: string) =>
    getApiClient().post(`/api/orders/${orderId}/submit`, {}),
};

// Kitchen API
export const kitchenAPI = {
  getTickets: (branchId: string) =>
    getApiClient().get(`/api/kitchen/tickets/branch/${branchId}`),
  acceptTicket: (ticketId: string) =>
    getApiClient().post(`/api/kitchen/tickets/${ticketId}/accept`, {}),
  startPreparing: (ticketId: string, estimatedMinutes: number) =>
    getApiClient().post(`/api/kitchen/tickets/${ticketId}/start`, { estimatedMinutes }),
  complete: (ticketId: string) =>
    getApiClient().post(`/api/kitchen/tickets/${ticketId}/complete`, {}),
};

// Payment API
export const paymentAPI = {
  getPending: () =>
    getApiClient().get('/api/payments/pending'),
  create: (data: any) =>
    getApiClient().post('/api/payments', data),
  approve: (paymentId: string) =>
    getApiClient().post(`/api/payments/${paymentId}/approve`, {}),
  reject: (paymentId: string, reason: string) =>
    getApiClient().post(`/api/payments/${paymentId}/reject`, { reason }),
  getTotalAsset: () =>
    getApiClient().get('/api/payments/analytics/total-asset'),
};

// Feedback API
export const feedbackAPI = {
  submit: (data: any) =>
    getApiClient().post('/api/feedback', data),
  getAll: (page?: number, limit?: number) =>
    getApiClient().get('/api/feedback', { params: { page, limit } }),
  getAnalytics: () =>
    getApiClient().get('/api/feedback/analytics/summary'),
};

// Notification API
export const notificationAPI = {
  getAll: (page?: number, limit?: number, unreadOnly?: boolean) =>
    getApiClient().get('/api/notifications', { params: { page, limit, unreadOnly } }),
  markAsRead: (notificationId: string) =>
    getApiClient().post(`/api/notifications/${notificationId}/read`, {}),
  markAllAsRead: () =>
    getApiClient().post('/api/notifications/mark-all-read', {}),
  delete: (notificationId: string) =>
    getApiClient().delete(`/api/notifications/${notificationId}`),
};

// User API
export const userAPI = {
  getAll: (role?: string, status?: string) =>
    getApiClient().get('/api/users', { params: { role, status } }),
  getById: (userId: string) =>
    getApiClient().get(`/api/users/${userId}`),
  create: (data: any) => {
    console.log('🔥 [USER-API] Creating user, payload:', JSON.stringify(data));
    if (data.role === 'kitchen') {
      console.log('🔥 [USER-API] KITCHEN role - assignedKitchen:', data.assignedKitchen);
    }
    return getApiClient().post('/api/users', data);
  },
  update: (userId: string, data: any) => {
    console.log('🔥 [USER-API] Updating user:', userId, 'payload:', JSON.stringify(data));
    if (data.role === 'kitchen' || data.assignedKitchen) {
      console.log('🔥 [USER-API] KITCHEN update - assignedKitchen:', data.assignedKitchen);
    }
    return getApiClient().put(`/api/users/${userId}`, data);
  },
  delete: (userId: string) =>
    getApiClient().delete(`/api/users/${userId}`),
};

// Admin API
export const adminAPI = {
  getDashboardOverview: () =>
    getApiClient().get('/api/admin/dashboard/overview'),
  getOrdersAnalytics: () =>
    getApiClient().get('/api/admin/orders/analytics'),
  getFinancialReports: () =>
    getApiClient().get('/api/admin/reports/financial'),
};

// Audit API
export const auditAPI = {
  getLogs: (userId?: string, action?: string, entity?: string, page?: number, limit?: number) =>
    getApiClient().get('/api/audit', { params: { userId, action, entity, page, limit } }),
  getEntityTrail: (entityId: string) =>
    getApiClient().get(`/api/audit/entity/${entityId}`),
};

// Robot API
export const robotAPI = {
  // Robot management
  getAll: () => getApiClient().get('/api/robots'),
  getById: (robotId: string) => getApiClient().get(`/api/robots/${robotId}`),
  create: (data: any) => getApiClient().post('/api/robots', data),
  update: (robotId: string, data: any) => getApiClient().put(`/api/robots/${robotId}`, data),
  delete: (robotId: string) => getApiClient().delete(`/api/robots/${robotId}`),
  
  // Robot control commands
  sendCommand: (robotId: string, command: string, params?: any) =>
    getApiClient().post(`/api/robots/${robotId}/command`, { command, params }),
  emergencyStop: (robotId: string) =>
    getApiClient().post(`/api/robots/${robotId}/emergency-stop`),
  clearEmergency: (robotId: string) =>
    getApiClient().post(`/api/robots/${robotId}/clear-emergency`),
  
  // Missions
  getMissions: (robotId?: string) =>
    getApiClient().get('/api/robots/missions', { params: { robotId } }),
  createMission: (data: any) =>
    getApiClient().post('/api/robots/missions', data),
  updateMission: (missionId: string, data: any) =>
    getApiClient().put(`/api/robots/missions/${missionId}`, data),
  cancelMission: (missionId: string) =>
    getApiClient().post(`/api/robots/missions/${missionId}/cancel`),
  
  // Events and errors
  getEvents: (robotId?: string) =>
    getApiClient().get('/api/robots/events', { params: { robotId } }),
  getErrors: (robotId?: string) =>
    getApiClient().get('/api/robots/errors', { params: { robotId } }),
  acknowledgeError: (errorId: string) =>
    getApiClient().post(`/api/robots/errors/${errorId}/acknowledge`),
  resolveError: (errorId: string) =>
    getApiClient().post(`/api/robots/errors/${errorId}/resolve`),
  
  // Destinations
  getDestinations: () => getApiClient().get('/api/robots/destinations'),
  createDestination: (data: any) => getApiClient().post('/api/robots/destinations', data),
  updateDestination: (id: string, data: any) =>
    getApiClient().put(`/api/robots/destinations/${id}`, data),
  deleteDestination: (id: string) =>
    getApiClient().delete(`/api/robots/destinations/${id}`),
  
  // Configuration
  getConfig: (robotId: string) => getApiClient().get(`/api/robots/${robotId}/config`),
  updateConfig: (robotId: string, data: any) =>
    getApiClient().put(`/api/robots/${robotId}/config`, data),
};
