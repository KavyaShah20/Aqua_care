import { create } from 'zustand';
import * as notificationService from '../services/notificationService';

const useNotificationStore = create((set, get) => ({
  notifications: [],
  pagination: null,
  unreadCount: 0,
  isLoading: false,

  fetchNotifications: async (params = {}) => {
    set({ isLoading: true });
    try {
      const { data } = await notificationService.fetchNotifications(params);
      set({
        notifications: data.data.notifications,
        pagination: data.data.pagination,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  fetchUnreadCount: async () => {
    try {
      const { data } = await notificationService.fetchUnreadCount();
      set({ unreadCount: data.data.count });
    } catch {
      // Silently fail — don't break the UI
    }
  },

  markAsRead: async (id) => {
    try {
      await notificationService.markAsRead(id);
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n._id === id ? { ...n, isRead: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
    } catch (error) {
      throw error;
    }
  },

  markAllAsRead: async () => {
    try {
      await notificationService.markAllAsRead();
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
        unreadCount: 0,
      }));
    } catch (error) {
      throw error;
    }
  },
}));

export default useNotificationStore;
