import axios from 'axios';

const normalizeApiBase = (raw) => {
  const cleaned = (raw || '/api').trim().replace(/\/+$/, '');
  if (cleaned.startsWith('http') && !cleaned.endsWith('/api')) {
    return `${cleaned}/api`;
  }
  return cleaned;
};

const API_BASE_URL = normalizeApiBase(import.meta.env.VITE_API_BASE_URL);
const deriveAssetBase = () => {
  const explicit = (import.meta.env.VITE_ASSET_BASE_URL || '').trim().replace(/\/+$/, '');
  if (explicit) return explicit;
  if (API_BASE_URL.startsWith('http')) {
    try {
      return new URL(API_BASE_URL).origin;
    } catch {
      return '';
    }
  }
  return '';
};
const ASSET_BASE_URL = deriveAssetBase();

export const resolveAssetUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${ASSET_BASE_URL}${url}`;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthRoute =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/register') ||
      originalRequest?.url?.includes('/auth/refresh-token') ||
      originalRequest?.url?.includes('/admin/');

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthRoute) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.get(`${API_BASE_URL}/auth/refresh-token`, {
          withCredentials: true,
        });
        const newToken = res.data.accessToken;
        localStorage.setItem('accessToken', newToken);
        if (res.data.organization) {
          localStorage.setItem('organization', JSON.stringify(res.data.organization));
        }
        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('organization');
        const path = window.location.pathname;
        const isProtectedPath =
          path.startsWith('/dashboard') || path.startsWith('/events');
        if (isProtectedPath) {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
