import { apiGet, apiPost, apiPut, PageResult } from './api';

export interface LoginParams {
  username: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  userInfo: {
    id: number;
    username: string;
    name: string;
    email: string;
    department: string;
    avatar: string | null;
    roles: string[];
    permissions: string[];
  };
}

export interface UserInfo {
  id: number;
  username: string;
  name: string;
  email: string;
  department: string;
  avatar: string | null;
  roles: string[];
  permissions: string[];
}

export const authApi = {
  login: (params: LoginParams) => apiPost<LoginResponse>('/auth/login', params),
  register: (data: Record<string, unknown>) => apiPost<void>('/auth/register', data),
  refreshToken: (refreshToken: string) => apiPost<{ accessToken: string; refreshToken: string }>('/auth/refresh', { refreshToken }),
  getMe: () => apiGet<UserInfo>('/auth/me'),
};
