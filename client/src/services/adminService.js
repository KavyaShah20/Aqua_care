import api from './api';

// ── Dashboard ──
export const fetchDashboard = () => api.get('/admin/dashboard');

// ── Employees ──
export const fetchEmployees = (params) => api.get('/admin/employees', { params });
export const createEmployee = (data) => api.post('/admin/employees', data);
export const updateEmployee = (id, data) => api.put(`/admin/employees/${id}`, data);
export const toggleEmployeeStatus = (id) => api.patch(`/admin/employees/${id}/toggle-status`);

// ── Clients ──
export const fetchClients = (params) => api.get('/admin/clients', { params });
export const createClient = (data) => api.post('/admin/clients', data);
export const updateClient = (id, data) => api.put(`/admin/clients/${id}`, data);
export const toggleClientStatus = (id) => api.patch(`/admin/clients/${id}/toggle-status`);

// ── Complaints ──
export const fetchComplaints = (params) => api.get('/admin/complaints', { params });
export const assignComplaint = (id, data) => api.patch(`/admin/complaints/${id}/assign`, data);

// ── Services ──
export const fetchServices = (params) => api.get('/admin/services', { params });
export const assignService = (data) => api.post('/admin/services/assign', data);
export const updateService = (id, data) => api.put(`/admin/services/${id}`, data);

// ── Schedule Change Requests ──
export const fetchScheduleRequests = () => api.get('/admin/schedule-requests');
export const respondToScheduleRequest = (serviceId, requestId, data) =>
  api.patch(`/admin/schedule-requests/${serviceId}/${requestId}`, data);

// ── Parts ──
export const fetchParts = (params) => api.get('/admin/parts', { params });
export const createPart = (data) => api.post('/admin/parts', data);
export const updatePart = (id, data) => api.put(`/admin/parts/${id}`, data);
export const deletePart = (id) => api.delete(`/admin/parts/${id}`);

// ── Reports ──
export const fetchReport = (type, params) =>
  api.get(`/admin/reports/${type}`, { params });
export const downloadReport = (type, params) =>
  api.get(`/admin/reports/${type}`, {
    params,
    responseType: 'blob',
  });

// ── Plans ──
export const fetchPlans = () => api.get('/plans');
