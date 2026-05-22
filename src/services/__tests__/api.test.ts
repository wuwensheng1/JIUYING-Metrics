import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('axios', () => {
  const interceptorCallbacks: {
    request: Array<{ onFulfilled: Function; onRejected: Function }>;
    response: Array<{ onFulfilled: Function; onRejected: Function }>;
  } = { request: [], response: [] };

  const mockInstance: any = vi.fn();
  mockInstance.get = vi.fn();
  mockInstance.post = vi.fn();
  mockInstance.put = vi.fn();
  mockInstance.delete = vi.fn();
  mockInstance.interceptors = {
    request: {
      use: vi.fn((onFulfilled: Function, onRejected: Function) => {
        interceptorCallbacks.request.push({ onFulfilled, onRejected });
      }),
    },
    response: {
      use: vi.fn((onFulfilled: Function, onRejected: Function) => {
        interceptorCallbacks.response.push({ onFulfilled, onRejected });
      }),
    },
  };

  const mockAxios = {
    create: vi.fn(() => mockInstance),
    post: vi.fn(),
  };

  return {
    default: mockAxios,
    __mockInstance: mockInstance,
    __interceptorCallbacks: interceptorCallbacks,
  };
});

const mockUpdateToken = vi.fn();
vi.mock('@/stores/authStore', () => ({
  useAuthStore: {
    getState: vi.fn(() => ({
      updateToken: mockUpdateToken,
    })),
  },
}));

import apiClient, { apiGet, apiPost, apiPut, apiDelete } from '../api';

describe('api utility', () => {
  let mockInstance: any;
  let interceptorCallbacks: any;
  let mockAxios: any;
  let requestFulfilled: Function;
  let requestRejected: Function;
  let responseFulfilled: Function;
  let responseRejected: Function;

  let createCallArgs: any;

  beforeAll(async () => {
    const axiosModule = await import('axios');
    mockInstance = (axiosModule as any).__mockInstance;
    mockAxios = (axiosModule as any).default;
    interceptorCallbacks = (axiosModule as any).__interceptorCallbacks;

    requestFulfilled = interceptorCallbacks.request[0]?.onFulfilled;
    requestRejected = interceptorCallbacks.request[0]?.onRejected;
    responseFulfilled = interceptorCallbacks.response[0]?.onFulfilled;
    responseRejected = interceptorCallbacks.response[0]?.onRejected;

    createCallArgs = mockAxios.create.mock.calls[0]?.[0];
  });

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe('axios instance configuration', () => {
    it('creates axios instance with correct base URL and headers', () => {
      expect(createCallArgs).toMatchObject({
        baseURL: '/api/v1',
        timeout: 60000,
        headers: { 'Content-Type': 'application/json' },
      });
    });
  });

  describe('request interceptor', () => {
    it('adds Authorization header when token exists in localStorage', () => {
      localStorage.setItem(
        'auth-storage',
        JSON.stringify({ state: { token: 'test-token-123' } })
      );
      const config = { headers: {} as Record<string, string> };
      const result = requestFulfilled(config);
      expect(result.headers.Authorization).toBe('Bearer test-token-123');
    });

    it('does not add Authorization header when no token in localStorage', () => {
      const config = { headers: {} as Record<string, string> };
      const result = requestFulfilled(config);
      expect(result.headers.Authorization).toBeUndefined();
    });

    it('does not add Authorization header when token is empty', () => {
      localStorage.setItem('auth-storage', JSON.stringify({ state: { token: '' } }));
      const config = { headers: {} as Record<string, string> };
      const result = requestFulfilled(config);
      expect(result.headers.Authorization).toBeUndefined();
    });

    it('handles malformed JSON in auth-storage gracefully', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      localStorage.setItem('auth-storage', 'invalid-json');
      const config = { headers: {} as Record<string, string> };
      const result = requestFulfilled(config);
      expect(result.headers.Authorization).toBeUndefined();
      expect(warnSpy).toHaveBeenCalled();
      warnSpy.mockRestore();
    });

    it('handles auth-storage without state property', () => {
      localStorage.setItem('auth-storage', JSON.stringify({ other: true }));
      const config = { headers: {} as Record<string, string> };
      const result = requestFulfilled(config);
      expect(result.headers.Authorization).toBeUndefined();
    });

    it('rejects on request interceptor error', async () => {
      const error = new Error('request setup error');
      await expect(requestRejected(error)).rejects.toThrow('request setup error');
    });
  });

  describe('response interceptor - success', () => {
    it('passes through successful response with code 200', () => {
      const response = { data: { code: 200, message: 'ok', data: 'result' } };
      const result = responseFulfilled(response);
      expect(result).toEqual(response);
    });

    it('passes through response without code field', () => {
      const response = { data: { message: 'ok' } };
      const result = responseFulfilled(response);
      expect(result).toEqual(response);
    });

    it('rejects response with non-200 code', async () => {
      const response = { data: { code: 400, message: 'Bad Request' } };
      await expect(responseFulfilled(response)).rejects.toThrow('Bad Request');
    });

    it('rejects response with non-200 code and default message', async () => {
      const response = { data: { code: 500 } };
      await expect(responseFulfilled(response)).rejects.toThrow('请求失败');
    });

    it('attaches code to error object for non-200 responses', async () => {
      const response = { data: { code: 400, message: 'Bad Request' } };
      try {
        await responseFulfilled(response);
      } catch (error: any) {
        expect(error.code).toBe(400);
      }
    });
  });

  describe('response interceptor - 401 handling', () => {
    it('redirects to login when no refreshToken available', async () => {
      delete (window as any).location;
      (window as any).location = { href: '' };

      const originalRequest = { headers: {} as any, _retry: false };
      const error = {
        config: originalRequest,
        response: { status: 401, data: { message: 'Unauthorized' } },
      };

      await expect(responseRejected(error)).rejects.toThrow('登录已过期，请重新登录');
      expect(localStorage.getItem('auth-storage')).toBeNull();
      expect(window.location.href).toBe('/login');
    });

    it('redirects to login when refreshToken is missing in storage', async () => {
      delete (window as any).location;
      (window as any).location = { href: '' };

      localStorage.setItem(
        'auth-storage',
        JSON.stringify({ state: { token: 'expired', refreshToken: null } })
      );

      const originalRequest = { headers: {} as any, _retry: false };
      const error = {
        config: originalRequest,
        response: { status: 401, data: { message: 'Unauthorized' } },
      };

      await expect(responseRejected(error)).rejects.toThrow('登录已过期，请重新登录');
    });

    it('refreshes token and retries original request on 401', async () => {
      localStorage.setItem(
        'auth-storage',
        JSON.stringify({ state: { token: 'expired', refreshToken: 'valid-refresh' } })
      );

      mockAxios.post.mockResolvedValueOnce({
        data: { data: { accessToken: 'new-token', refreshToken: 'new-refresh' } },
      });
      mockInstance.mockResolvedValueOnce({
        data: { code: 200, data: 'retry-success' },
      });

      const originalRequest = { headers: {} as any, _retry: false };
      const error = {
        config: originalRequest,
        response: { status: 401, data: {} },
      };

      const result = await responseRejected(error);

      expect(mockUpdateToken).toHaveBeenCalledWith('new-token', 'new-refresh');
      expect(originalRequest.headers.Authorization).toBe('Bearer new-token');
      expect(result.data.data).toBe('retry-success');
    });

    it('handles token refresh without new refresh token', async () => {
      localStorage.setItem(
        'auth-storage',
        JSON.stringify({ state: { token: 'expired', refreshToken: 'valid-refresh' } })
      );

      mockAxios.post.mockResolvedValueOnce({
        data: { data: { accessToken: 'new-token' } },
      });
      mockInstance.mockResolvedValueOnce({
        data: { code: 200, data: 'ok' },
      });

      const originalRequest = { headers: {} as any, _retry: false };
      const error = {
        config: originalRequest,
        response: { status: 401, data: {} },
      };

      await responseRejected(error);
      expect(mockUpdateToken).toHaveBeenCalledWith('new-token', undefined);
    });

    it('redirects to login when refresh returns no new token', async () => {
      delete (window as any).location;
      (window as any).location = { href: '' };

      localStorage.setItem(
        'auth-storage',
        JSON.stringify({ state: { token: 'expired', refreshToken: 'valid-refresh' } })
      );

      mockAxios.post.mockResolvedValueOnce({ data: { data: {} } });

      const originalRequest = { headers: {} as any, _retry: false };
      const error = {
        config: originalRequest,
        response: { status: 401, data: {} },
      };

      await expect(responseRejected(error)).rejects.toThrow('登录已过期，请重新登录');
      expect(window.location.href).toBe('/login');
    });

    it('redirects to login when refresh request fails', async () => {
      delete (window as any).location;
      (window as any).location = { href: '' };

      localStorage.setItem(
        'auth-storage',
        JSON.stringify({ state: { token: 'expired', refreshToken: 'valid-refresh' } })
      );

      mockAxios.post.mockRejectedValueOnce(new Error('Network error'));

      const originalRequest = { headers: {} as any, _retry: false };
      const error = {
        config: originalRequest,
        response: { status: 401, data: {} },
      };

      await expect(responseRejected(error)).rejects.toThrow('登录已过期，请重新登录');
      expect(window.location.href).toBe('/login');
    });

    it('does not retry if _retry is already true', async () => {
      const originalRequest = { headers: {} as any, _retry: true };
      const error = {
        config: originalRequest,
        response: { status: 401, data: {} },
      };

      await expect(responseRejected(error)).rejects.toThrow();
      expect(mockAxios.post).not.toHaveBeenCalled();
    });

    it('queues concurrent requests during token refresh', async () => {
      localStorage.setItem(
        'auth-storage',
        JSON.stringify({ state: { token: 'expired', refreshToken: 'valid-refresh' } })
      );

      let resolveRefresh: (value: any) => void;
      const refreshPromise = new Promise(resolve => { resolveRefresh = resolve; });
      mockAxios.post.mockReturnValueOnce(refreshPromise);

      const originalRequest1 = { headers: {} as any, _retry: false };
      const originalRequest2 = { headers: {} as any, _retry: false };

      const error1 = { config: originalRequest1, response: { status: 401, data: {} } };
      const error2 = { config: originalRequest2, response: { status: 401, data: {} } };

      const promise1 = responseRejected(error1);
      const promise2 = responseRejected(error2);

      await new Promise(r => setTimeout(r, 0));

      mockInstance.mockResolvedValue({ data: { code: 200, data: 'retried' } });

      resolveRefresh!({ data: { data: { accessToken: 'new-token', refreshToken: 'new-refresh' } } } );

      const result1 = await promise1;
      const result2 = await promise2;

      expect(result1.data.data).toBe('retried');
      expect(result2.data.data).toBe('retried');
      expect(originalRequest2.headers.Authorization).toBe('Bearer new-token');
      expect(originalRequest1.headers.Authorization).toBe('Bearer new-token');
    });

    it('rejects queued requests when refresh returns no token', async () => {
      delete (window as any).location;
      (window as any).location = { href: '' };

      localStorage.setItem(
        'auth-storage',
        JSON.stringify({ state: { token: 'expired', refreshToken: 'valid-refresh' } })
      );

      let resolveRefresh: (value: any) => void;
      const refreshPromise = new Promise(resolve => { resolveRefresh = resolve; });
      mockAxios.post.mockReturnValueOnce(refreshPromise);

      const originalRequest1 = { headers: {} as any, _retry: false };
      const originalRequest2 = { headers: {} as any, _retry: false };

      const error1 = { config: originalRequest1, response: { status: 401, data: {} } };
      const error2 = { config: originalRequest2, response: { status: 401, data: {} } };

      const promise1 = responseRejected(error1);
      const promise2 = responseRejected(error2);

      await new Promise(r => setTimeout(r, 0));

      resolveRefresh!({ data: { data: {} } });

      await expect(promise1).rejects.toThrow();
      await expect(promise2).rejects.toThrow();
    });
  });

  describe('response interceptor - 403 handling', () => {
    it('redirects to /403 on 403 response', async () => {
      delete (window as any).location;
      (window as any).location = { href: '', pathname: '/dashboard' };

      const error = {
        config: { _retry: false },
        response: { status: 403, data: { message: 'Forbidden' } },
      };

      await expect(responseRejected(error)).rejects.toThrow('没有权限访问该资源');
      expect(window.location.href).toBe('/403');
    });

    it('does not redirect if already on /403 page', async () => {
      delete (window as any).location;
      (window as any).location = { href: '', pathname: '/403' };

      const error = {
        config: { _retry: false },
        response: { status: 403, data: { message: 'Forbidden' } },
      };

      await expect(responseRejected(error)).rejects.toThrow('没有权限访问该资源');
      expect(window.location.href).toBe('');
    });

    it('does not redirect if on /login page', async () => {
      delete (window as any).location;
      (window as any).location = { href: '', pathname: '/login' };

      const error = {
        config: { _retry: false },
        response: { status: 403, data: { message: 'Forbidden' } },
      };

      await expect(responseRejected(error)).rejects.toThrow('没有权限访问该资源');
      expect(window.location.href).toBe('');
    });
  });

  describe('response interceptor - other error statuses', () => {
    it('handles 400 error with message', async () => {
      const error = { config: {}, response: { status: 400, data: { message: 'Invalid input' } } };
      await expect(responseRejected(error)).rejects.toThrow('Invalid input');
    });

    it('handles 404 error with default message', async () => {
      const error = { config: {}, response: { status: 404, data: {} } };
      await expect(responseRejected(error)).rejects.toThrow('请求失败 (404)');
    });

    it('handles 500 error with default message', async () => {
      const error = { config: {}, response: { status: 500, data: {} } };
      await expect(responseRejected(error)).rejects.toThrow('请求失败 (500)');
    });
  });

  describe('response interceptor - network errors', () => {
    it('handles ECONNABORTED as timeout', async () => {
      const error = { code: 'ECONNABORTED', config: {} };
      await expect(responseRejected(error)).rejects.toThrow('请求超时，请稍后重试');
    });

    it('handles generic network error', async () => {
      const error = { code: 'ERR_NETWORK', config: {} };
      await expect(responseRejected(error)).rejects.toThrow('网络错误，请检查网络连接');
    });

    it('handles error without response or code', async () => {
      const error = { config: {} };
      await expect(responseRejected(error)).rejects.toThrow('网络错误，请检查网络连接');
    });
  });

  describe('apiGet', () => {
    it('constructs correct URL and returns data', async () => {
      mockInstance.get.mockResolvedValueOnce({
        data: { code: 200, message: 'ok', data: [{ id: 1, name: 'test' }] },
      });

      const result = await apiGet('/metrics', { page: 1 });

      expect(mockInstance.get).toHaveBeenCalledWith('/metrics', { params: { page: 1 } });
      expect(result).toEqual([{ id: 1, name: 'test' }]);
    });
  });

  describe('apiPost', () => {
    it('sends data and returns response data', async () => {
      mockInstance.post.mockResolvedValueOnce({
        data: { code: 200, message: 'ok', data: { id: 1 } },
      });

      const result = await apiPost('/metrics', { name: 'new' });

      expect(mockInstance.post).toHaveBeenCalledWith('/metrics', { name: 'new' });
      expect(result).toEqual({ id: 1 });
    });
  });

  describe('apiPut', () => {
    it('sends data and returns response data', async () => {
      mockInstance.put.mockResolvedValueOnce({
        data: { code: 200, message: 'ok', data: { id: 1, updated: true } },
      });

      const result = await apiPut('/metrics/1', { name: 'updated' });

      expect(mockInstance.put).toHaveBeenCalledWith('/metrics/1', { name: 'updated' });
      expect(result).toEqual({ id: 1, updated: true });
    });
  });

  describe('apiDelete', () => {
    it('sends delete request and returns response data', async () => {
      mockInstance.delete.mockResolvedValueOnce({
        data: { code: 200, message: 'ok', data: { deleted: true } },
      });

      const result = await apiDelete('/metrics/1');

      expect(mockInstance.delete).toHaveBeenCalledWith('/metrics/1', { data: undefined });
      expect(result).toEqual({ deleted: true });
    });

    it('sends delete request with data', async () => {
      mockInstance.delete.mockResolvedValueOnce({
        data: { code: 200, message: 'ok', data: null },
      });

      await apiDelete('/metrics', { ids: [1, 2] });

      expect(mockInstance.delete).toHaveBeenCalledWith('/metrics', { data: { ids: [1, 2] } });
    });
  });
});
