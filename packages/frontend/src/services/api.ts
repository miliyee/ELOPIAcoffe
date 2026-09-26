import axios, { AxiosInstance } from 'axios';
import { useAuthStore } from '../store/authStore';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

console.log('[API CONFIG] Base URL:', API_URL);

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
    getApiClient().post('/auth/login', { username, password }),
  register: (data: any) =>
    getApiClient().post('/auth/register', data),
  refresh: (refreshToken: string) =>
    getApiClient().post('/auth/refresh', { refreshToken }),
  changePassword: (currentPassword: string, newPassword: string) =>
    getApiClient().post('/auth/change-password', { currentPassword, newPassword }),
  getMe: () => getApiClient().get('/auth/me'),
};

// Table API
export const tableAPI = {
  getByBranch: (branchId: string) =>
    getApiClient().get(`/tables/branch/${branchId}`),
  getByQRCode: (code: string) =>
    getApiClient().get(`/tables/qr/${code}`),
  getById: (tableId: string) =>
    getApiClient().get(`/tables/${tableId}`),
  create: (data: any) =>
    getApiClient().post('/tables', data),
  update: (tableId: string, data: any) =>
    getApiClient().put(`/tables/${tableId}`, data),
  assignWaiter: (tableId: string, waiterId: string) =>
    getApiClient().post(`/tables/${tableId}/assign-waiter`, { waiterId }),
};

// Menu API
export const menuAPI = {
  getCategories: (restaurantId: string) =>
    getApiClient().get(`/menu/categories/${restaurantId}`),
  getItemsByCategory: (categoryId: string) =>
    getApiClient().get(`/menu/items/category/${categoryId}`),
  getItemsByRestaurant: (restaurantId: string) =>
    getApiClient().get(`/menu/items/restaurant/${restaurantId}`),
  createCategory: (data: any) =>
    getApiClient().post('/menu/categories', data),
  createItem: (data: any) =>
    getApiClient().post('/menu/items', data),
  updateItem: (itemId: string, data: any) =>
    getApiClient().put(`/menu/items/${itemId}`, data),
};

// Order API
export const orderAPI = {
  create: (data: any) =>
    getApiClient().post('/orders', data),
  getById: (orderId: string) =>
    getApiClient().get(`/orders/${orderId}`),
  getByTable: (tableId: string) =>
    getApiClient().get(`/orders/table/${tableId}`),
  submit: (orderId: string) =>
    getApiClient().post(`/orders/${orderId}/submit`, {}),
};

// Kitchen API
export const kitchenAPI = {
  getTickets: (branchId: string) =>
    getApiClient().get(`/kitchen/tickets/branch/${branchId}`),
  acceptTicket: (ticketId: string) =>
    getApiClient().post(`/kitchen/tickets/${ticketId}/accept`, {}),
  startPreparing: (ticketId: string, estimatedMinutes: number) =>
    getApiClient().post(`/kitchen/tickets/${ticketId}/start`, { estimatedMinutes }),
  complete: (ticketId: string) =>
    getApiClient().post(`/kitchen/tickets/${ticketId}/complete`, {}),
};

// Payment API
export const paymentAPI = {
  getPending: () =>
    getApiClient().get('/payments/pending'),
  create: (data: any) =>
    getApiClient().post('/payments', data),
  approve: (paymentId: string) =>
    getApiClient().post(`/payments/${paymentId}/approve`, {}),
  reject: (paymentId: string, reason: string) =>
    getApiClient().post(`/payments/${paymentId}/reject`, { reason }),
  getTotalAsset: () =>
    getApiClient().get('/payments/analytics/total-asset'),
};

// Feedback API
export const feedbackAPI = {
  submit: (data: any) =>
    getApiClient().post('/feedback', data),
  getAll: (page?: number, limit?: number) =>
    getApiClient().get('/feedback', { params: { page, limit } }),
  getAnalytics: () =>
    getApiClient().get('/feedback/analytics/summary'),
};

// Notification API
export const notificationAPI = {
  getAll: (page?: number, limit?: number, unreadOnly?: boolean) =>
    getApiClient().get('/notifications', { params: { page, limit, unreadOnly } }),
  markAsRead: (notificationId: string) =>
    getApiClient().post(`/notifications/${notificationId}/read`, {}),
  markAllAsRead: () =>
    getApiClient().post('/notifications/mark-all-read', {}),
  delete: (notificationId: string) =>
    getApiClient().delete(`/notifications/${notificationId}`),
};

// User API
export const userAPI = {
  getAll: (role?: string, status?: string) =>
    getApiClient().get('/users', { params: { role, status } }),
  getById: (userId: string) =>
    getApiClient().get(`/users/${userId}`),
  create: (data: any) =>
    getApiClient().post('/users', data),
  update: (userId: string, data: any) =>
    getApiClient().put(`/users/${userId}`, data),
  delete: (userId: string) =>
    getApiClient().delete(`/users/${userId}`),
};

// Admin API
export const adminAPI = {
  getDashboardOverview: () =>
    getApiClient().get('/admin/dashboard/overview'),
  getOrdersAnalytics: () =>
    getApiClient().get('/admin/orders/analytics'),
  getFinancialReports: () =>
    getApiClient().get('/admin/reports/financial'),
};

// Audit API
export const auditAPI = {
  getLogs: (userId?: string, action?: string, entity?: string, page?: number, limit?: number) =>
    getApiClient().get('/audit', { params: { userId, action, entity, page, limit } }),
  getEntityTrail: (entityId: string) =>
    getApiClient().get(`/audit/entity/${entityId}`),
};

// Robot API
export const robotAPI = {
  // Robot management
  getAll: () => getApiClient().get('/robots'),
  getById: (robotId: string) => getApiClient().get(`/robots/${robotId}`),
  create: (data: any) => getApiClient().post('/robots', data),
  update: (robotId: string, data: any) => getApiClient().put(`/robots/${robotId}`, data),
  delete: (robotId: string) => getApiClient().delete(`/robots/${robotId}`),
  
  // Robot control commands
  sendCommand: (robotId: string, command: string, params?: any) =>
    getApiClient().post(`/robots/${robotId}/command`, { command, params }),
  emergencyStop: (robotId: string) =>
    getApiClient().post(`/robots/${robotId}/emergency-stop`),
  clearEmergency: (robotId: string) =>
    getApiClient().post(`/robots/${robotId}/clear-emergency`),
  
  // Missions
  getMissions: (robotId?: string) =>
    getApiClient().get('/robots/missions', { params: { robotId } }),
  createMission: (data: any) =>
    getApiClient().post('/robots/missions', data),
  updateMission: (missionId: string, data: any) =>
    getApiClient().put(`/robots/missions/${missionId}`, data),
  cancelMission: (missionId: string) =>
    getApiClient().post(`/robots/missions/${missionId}/cancel`),
  
  // Events and errors
  getEvents: (robotId?: string) =>
    getApiClient().get('/robots/events', { params: { robotId } }),
  getErrors: (robotId?: string) =>
    getApiClient().get('/robots/errors', { params: { robotId } }),
  acknowledgeError: (errorId: string) =>
    getApiClient().post(`/robots/errors/${errorId}/acknowledge`),
  resolveError: (errorId: string) =>
    getApiClient().post(`/robots/errors/${errorId}/resolve`),
  
  // Destinations
  getDestinations: () => getApiClient().get('/robots/destinations'),
  createDestination: (data: any) => getApiClient().post('/robots/destinations', data),
  updateDestination: (id: string, data: any) =>
    getApiClient().put(`/robots/destinations/${id}`, data),
  deleteDestination: (id: string) =>
    getApiClient().delete(`/robots/destinations/${id}`),
  
  // Configuration
  getConfig: (robotId: string) => getApiClient().get(`/robots/${robotId}/config`),
  updateConfig: (robotId: string, data: any) =>
    getApiClient().put(`/robots/${robotId}/config`, data),
};
