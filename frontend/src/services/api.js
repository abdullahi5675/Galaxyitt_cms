import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      // Remove 'Bearer ' if already present to avoid duplication
      const cleanToken = token.replace('Bearer ', '');
      config.headers.Authorization = `Bearer ${cleanToken}`;
      console.log('🔐 Token added to request:', cleanToken.substring(0, 20) + '...');
    } else {
      console.warn('⚠️ No token found in localStorage');
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Don't redirect/reload if it's a login attempt failure (credentials related)
    const isLoginRequest = error.config?.url?.endsWith('/auth/login');

    if (error.response?.status === 401 && !isLoginRequest) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('userRole');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth Services
export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  refreshToken: () => api.post('/auth/refresh'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

// User Services
export const userService = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  getUsers: (params) => api.get('/users', { params }),
  getUserById: (id) => api.get(`/users/${id}`),
  createUser: (data) => api.post('/users', data),
  updateUser: (id, data) => api.put(`/users/${id}`, data),
  deleteUser: (id) => api.delete(`/users/${id}`),
  changePassword: (data) => api.put('/users/change-password', data),
};

// Customer Services
export const customerService = {
  getCustomers: (params) => api.get('/customers', { params }),
  getCustomerById: (id) => api.get(`/customers/${id}`),
  createCustomer: (data) => api.post('/customers', data),
  updateCustomer: (id, data) => api.put(`/customers/${id}`, data),
  deleteCustomer: (id) => api.delete(`/customers/${id}`),
  getCustomerStats: () => api.get('/customers/stats'),
};

// Service Request Services
export const serviceRequestService = {
  getRequests: (params) => api.get('/service-requests', { params }),
  getRequestById: (id) => api.get(`/service-requests/${id}`),
  getRequestByTrackingId: (trackingId) => api.get(`/service-requests/tracking/${trackingId}`),
  createRequest: (data) => api.post('/service-requests', data),
  updateRequest: (id, data) => api.put(`/service-requests/${id}`, data),
  deleteRequest: (id) => api.delete(`/service-requests/${id}`),
  updateStatus: (id, status) => api.put(`/service-requests/${id}/status`, { status }),
  assignRequest: (id, assigneeId) => api.put(`/service-requests/${id}/assign`, { assigneeId }),
  getRequestStats: () => api.get('/service-requests/stats'),
};

// Ticket Services
export const ticketService = {
  getTickets: (params) => api.get('/tickets', { params }),
  getTicketById: (id) => api.get(`/tickets/${id}`),
  createTicket: (data) => api.post('/tickets', data),
  updateTicket: (id, data) => api.put(`/tickets/${id}`, data),
  deleteTicket: (id) => api.delete(`/tickets/${id}`),
  updateTicketStatus: (id, statusOrData) => api.put(`/tickets/${id}/status`, typeof statusOrData === 'object' ? statusOrData : { status: statusOrData }),
  assignTicket: (id, assigned_to) => api.put(`/tickets/${id}/assign`, { assigned_to }),
  addMessage: (id, message) => api.post(`/tickets/${id}/messages`, { message }),
  getTicketStats: () => api.get('/tickets/stats'),
};

// Service Services
export const serviceService = {
  getServices: (params) => api.get('/services', { params }),
  getServiceById: (id) => api.get(`/services/${id}`),
  createService: (data) => api.post('/services', data),
  updateService: (id, data) => api.put(`/services/${id}`, data),
  deleteService: (id) => api.delete(`/services/${id}`),
  getServiceStats: () => api.get('/services/stats'),
};

// Department Services
export const departmentService = {
  getDepartments: () => api.get('/departments'),
  getDepartmentById: (id) => api.get(`/departments/${id}`),
  createDepartment: (data) => api.post('/departments', data),
  updateDepartment: (id, data) => api.put(`/departments/${id}`, data),
  deleteDepartment: (id) => api.delete(`/departments/${id}`),
  getDepartmentStats: (id) => api.get(`/departments/${id}/stats`),
};

// Dashboard Services
export const dashboardService = {
  getOverviewStats: () => api.get('/dashboard/overview'),
  getDepartmentStats: () => api.get('/dashboard/department-stats'),
  getRecentActivities: () => api.get('/dashboard/recent-activities'),
  getPerformanceMetrics: () => api.get('/dashboard/performance'),
};

// Report Services
export const reportService = {
  generateReport: (type, params) => api.get(`/reports/${type}`, { params }),
  getReportTemplates: () => api.get('/reports/templates'),
  exportReport: (type, format, params) =>
    api.get(`/reports/${type}/export/${format}`, {
      params,
      responseType: 'blob',
    }),
};

// Notification Services
export const notificationService = {
  getNotifications: () => api.get('/notifications'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  deleteNotification: (id) => api.delete(`/notifications/${id}`),
  getUnreadCount: () => api.get('/notifications/unread-count'),
};

// File Upload Service
export const uploadService = {
  uploadFile: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  deleteFile: (filename) => api.delete(`/upload/${filename}`),
};

export default api;
