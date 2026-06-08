import api from './api';

export const fetchNotifications = (params) => api.get('/notifications', { params });
export const fetchUnreadCount = () => api.get('/notifications/unread-count');
export const markAsRead = (id) => api.put(`/notifications/${id}/read`);
export const markAllAsRead = () => api.put('/notifications/mark-all-read');
