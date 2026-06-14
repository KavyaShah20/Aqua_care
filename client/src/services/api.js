import axios from 'axios';
import useToastStore from '../store/toastStore';
import useLoadingStore from '../store/loadingStore';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // Send cookies with every request
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor — attach access token and start loading
api.interceptors.request.use(
  (config) => {
    useLoadingStore.getState().startRequest();
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    useLoadingStore.getState().endRequest();
    return Promise.reject(error);
  }
);

// Response interceptor — auto-refresh on 401 and handle loading/toasts
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => {
    useLoadingStore.getState().endRequest();

    // Trigger success toasts for mutation methods (POST, PUT, DELETE, PATCH)
    const method = response.config?.method?.toUpperCase();
    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
      const url = response.config?.url;
      const isAuthSilence =
        url?.includes('/auth/refresh-token') ||
        url?.includes('/auth/login') ||
        url?.includes('/auth/logout');
      if (!isAuthSilence) {
        const message = response.data?.message || 'Action completed successfully!';
        useToastStore.getState().addToast(message, 'success');
      }
    }

    return response;
  },
  async (error) => {
    useLoadingStore.getState().endRequest();

    const originalRequest = error.config;
    const url = originalRequest?.url;

    // Show error toast if we are NOT retrying a 401 or doing a silent refresh
    const is401 = error.response?.status === 401;
    const isRefreshSilence = url?.includes('/auth/refresh-token');
    const willRetry = is401 && !originalRequest?._retry && !url?.includes('/auth/login');

    if (!willRetry && !isRefreshSilence) {
      const errorMessage =
        error.response?.data?.message || error.message || 'An unexpected error occurred';
      useToastStore.getState().addToast(errorMessage, 'error');
    }

    // If 401 and not already retrying
    if (error.response?.status === 401 && !originalRequest?._retry) {
      // Don't retry refresh-token or login requests
      if (
        originalRequest.url?.includes('/auth/refresh-token') ||
        originalRequest.url?.includes('/auth/login')
      ) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await api.post('/auth/refresh-token');
        const newToken = data.data.accessToken;
        localStorage.setItem('accessToken', newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        processQueue(null, newToken);
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        localStorage.removeItem('accessToken');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;

