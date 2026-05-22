import axios, { AxiosInstance, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/stores/authStore';

const API_BASE_URL = '/api/v1';

const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else if (token) {
      resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const authStorage = localStorage.getItem('auth-storage');
    if (authStorage) {
      try {
        const parsed = JSON.parse(authStorage);
        const token = parsed?.state?.token;
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch {
        console.warn('apiClient: 解析auth-storage中的token失败');
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => {
    const data = response.data;
    if (data && data.code !== undefined && data.code !== 200) {
      const error = new Error(data.message || '请求失败');
      (error as unknown as Record<string, unknown>).code = data.code;
      return Promise.reject(error);
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    if (error.response) {
      const { status } = error.response;

      if (status === 401 && !originalRequest._retry) {
        const authStorage = localStorage.getItem('auth-storage');
        const refreshToken = authStorage
          ? JSON.parse(authStorage)?.state?.refreshToken
          : null;

        if (!refreshToken) {
          localStorage.removeItem('auth-storage');
          window.location.href = '/login';
          return Promise.reject(new Error('登录已过期，请重新登录'));
        }

        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({
              resolve: (token: string) => {
                originalRequest.headers.Authorization = `Bearer ${token}`;
                resolve(apiClient(originalRequest));
              },
              reject,
            });
          });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh`, null, {
            params: { refreshToken },
          });
          const newToken = response.data?.data?.accessToken;
          const newRefreshToken = response.data?.data?.refreshToken;

          if (newToken) {
            useAuthStore.getState().updateToken(newToken, newRefreshToken || undefined);

            processQueue(null, newToken);
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return apiClient(originalRequest);
          } else {
            processQueue(new Error('Token刷新失败'));
            localStorage.removeItem('auth-storage');
            window.location.href = '/login';
            return Promise.reject(new Error('登录已过期，请重新登录'));
          }
        } catch (refreshError) {
          processQueue(refreshError);
          localStorage.removeItem('auth-storage');
          window.location.href = '/login';
          return Promise.reject(new Error('登录已过期，请重新登录'));
        } finally {
          isRefreshing = false;
        }
      }

      if (status === 403) {
        const currentPath = window.location.pathname;
        if (!currentPath.includes('/403') && !currentPath.includes('/login')) {
          window.location.href = '/403';
        }
        return Promise.reject(new Error('没有权限访问该资源'));
      }
      const message = error.response.data?.message || `请求失败 (${status})`;
      return Promise.reject(new Error(message));
    }
    if (error.code === 'ECONNABORTED') {
      return Promise.reject(new Error('请求超时，请稍后重试'));
    }
    return Promise.reject(new Error('网络错误，请检查网络连接'));
  }
);

export interface PageResult<T> {
  records: T[];
  total: number;
  page: number;
  size: number;
}

export interface ApiResult<T> {
  code: number;
  message: string;
  data: T;
}

export async function apiGet<T>(url: string, params?: unknown): Promise<T> {
  const response = await apiClient.get<ApiResult<T>>(url, { params });
  return response.data.data;
}

export async function apiPost<T>(url: string, data?: unknown): Promise<T> {
  const response = await apiClient.post<ApiResult<T>>(url, data);
  return response.data.data;
}

export async function apiPut<T>(url: string, data?: unknown): Promise<T> {
  const response = await apiClient.put<ApiResult<T>>(url, data);
  return response.data.data;
}

export async function apiDelete<T>(url: string, data?: unknown): Promise<T> {
  const response = await apiClient.delete<ApiResult<T>>(url, { data });
  return response.data.data;
}

export default apiClient;
