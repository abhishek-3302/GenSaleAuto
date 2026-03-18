import axios from 'axios';

const API_URL = '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me')
};

export const leadsAPI = {
  getAll: (params) => api.get('/leads', { params }),
  search: (data) => api.post('/leads/search', data),
  create: (data) => api.post('/leads', data),
  bulkCreate: (leads) => api.post('/leads/bulk', { leads }),
  getById: (id) => api.get(`/leads/${id}`),
  update: (id, data) => api.put(`/leads/${id}`, data),
  delete: (id) => api.delete(`/leads/${id}`),
  deleteAll: () => api.delete('/leads'),
  updateStatus: (id, data) => api.put(`/leads/${id}/status`, data),
  addNote: (id, note) => api.post(`/leads/${id}/notes`, { note }),
  export: () => api.get('/leads/export', { responseType: 'blob' })
};

export const whatsappAPI = {
  send: (leadId) => {
    console.log('whatsappAPI.send called with:', leadId);
    return api.post('/whatsapp/send', { leadId });
  },
  sendFollowup: (leadId) => api.post('/whatsapp/send-followup', { leadId })
};

export const emailAPI = {
  send: (leadId, email) => api.post('/email/send', { leadId, email }),
  sendFollowup: (leadId, email) => api.post('/email/send-followup', { leadId, email })
};

export const settingsAPI = {
  get: () => api.get('/settings'),
  update: (data) => api.put('/settings', data)
};

export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats')
};

export const quotationAPI = {
  generate: (data) => api.post('/quotation/generate', data, { responseType: 'blob' })
};

export default api;
