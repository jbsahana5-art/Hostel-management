/* ========================================================
   SAHAYA - Centralized API Service Client
   ======================================================== */

const API_BASE_URL = window.location.origin.includes('5000') 
  ? '/api' 
  : 'http://localhost:5000/api';

const API = {
  // Helper for Headers
  getHeaders(isFormData = false) {
    const token = localStorage.getItem('sahaya_token');
    const headers = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }
    return headers;
  },

  // Base Request Handler
  async request(endpoint, options = {}) {
    const isFormData = options.body instanceof FormData;
    const config = {
      method: options.method || 'GET',
      headers: this.getHeaders(isFormData),
      ...options
    };

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
      const data = await response.json();
      
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          // Token expired or invalid
          if (!endpoint.includes('/login') && !endpoint.includes('/register')) {
            localStorage.removeItem('sahaya_token');
            localStorage.removeItem('sahaya_user');
            window.location.reload();
          }
        }
        throw new Error(data.message || 'Server request failed');
      }
      return data;
    } catch (error) {
      console.error(`[API Error] ${endpoint}:`, error.message);
      throw error;
    }
  },

  // Student APIs
  students: {
    getAll: () => API.request('/students'),
    getById: (id) => API.request(`/students/${id}`)
  },

  // Auth APIs
  auth: {
    login: (credentials) => API.request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    register: (userData) => API.request('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
    getMe: () => API.request('/auth/me'),
    updateLanguage: (preferred_language) => API.request('/auth/language', { method: 'PUT', body: JSON.stringify({ preferred_language }) })
  },

  // Complaint APIs
  complaints: {
    getAll: () => API.request('/complaints'),
    getMy: () => API.request('/complaints/my'),
    getById: (id) => API.request(`/complaints/${id}`),
    create: (formData) => API.request('/complaints', { method: 'POST', body: formData }),
    getStats: () => API.request('/complaints/stats')
  },

  // Admin APIs
  admin: {
    getAdminComplaints: () => API.request('/admin/complaints'),
    assignStaff: (complaintId, staffId) => API.request(`/admin/complaints/${complaintId}/assign`, { method: 'PUT', body: JSON.stringify({ staff_id: staffId, staffId }) }),
    updatePriority: (complaintId, priority) => API.request(`/admin/complaints/${complaintId}/priority`, { method: 'PUT', body: JSON.stringify({ priority }) }),
    updateStatus: (complaintId, status, comment) => API.request(`/admin/complaints/${complaintId}/status`, { method: 'PUT', body: JSON.stringify({ status, comment }) }),
    getStaffList: () => API.request('/admin/staff'),
    getStudentsList: (query = '') => API.request(query ? `/admin/students/search?name=${encodeURIComponent(query)}` : '/admin/students'),
    getStudentById: (studentId) => API.request(`/admin/students/${studentId}`),
    getStudentComplaints: (studentId) => API.request(`/admin/students/${studentId}/complaints`),
    createComplaintForStudent: (data) => API.request('/admin/complaints', { method: 'POST', body: JSON.stringify(data) })
  },

  // Staff APIs
  staff: {
    getAssigned: () => API.request('/staff/complaints'),
    updateStatus: (complaintId, status, comment) => API.request(`/staff/complaints/${complaintId}/status`, { method: 'PUT', body: JSON.stringify({ status, comment }) })
  },

  // Notification & Feedback APIs
  notifications: {
    getAll: () => API.request('/notifications'),
    markAllRead: () => API.request('/notifications/read-all', { method: 'PUT' })
  },

  feedback: {
    submit: (feedbackData) => API.request('/feedback', { method: 'POST', body: JSON.stringify(feedbackData) }),
    getByComplaint: (complaintId) => API.request(`/feedback/${complaintId}`)
  }
};
