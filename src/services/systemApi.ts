import { apiGet, apiPost, apiPut, apiDelete, PageResult } from './api';
import apiClient from './api';
import { DataSourceDTO } from '@/types';

export interface DataSourceCreateDTO {
  sourceName: string;
  sourceType: string;
  host: string;
  port: number;
  databaseName: string;
  username: string;
  password?: string;
  description?: string;
}

export interface UserCreateDTO {
  username: string;
  name: string;
  password: string;
  email?: string;
  phone?: string;
  department?: string;
  role?: string;
  status?: number;
}

export interface RoleCreateDTO {
  roleCode: string;
  roleName: string;
  description?: string;
}

export interface ApprovalDTO {
  id: number;
  title: string;
  type: string;
  status: string;
  metricId: number | null;
  metricCode: string | null;
  metricName: string | null;
  content: string | null;
  reason: string | null;
  applicantId: number;
  applicantName: string;
  approverId: number | null;
  approverName: string | null;
  approveComment: string | null;
  approvedAt: string | null;
  createdAt: string;
}

export interface ApprovalFlowDTO {
  approvalId: number;
  currentLevel: number;
  totalLevels: number;
  levels: Array<{
    level: number;
    role: string;
    userId: number;
    userName: string;
    department: string;
  }>;
}

export interface ApprovalStatisticsDTO {
  total: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
}

export const approvalApi = {
  listPending: (page = 1, size = 20) =>
    apiGet<PageResult<ApprovalDTO>>('/approvals/pending', { page, size }),
  listMy: (page = 1, size = 20) =>
    apiGet<PageResult<ApprovalDTO>>('/approvals/my', { page, size }),
  getById: (id: number) => apiGet<ApprovalDTO>(`/approvals/${id}`),
  create: (data: { title: string; type: string; metricId?: number; content?: string; reason: string }) =>
    apiPost<void>('/approvals', data),
  approve: (id: number, data: { approved: boolean; comment?: string }) =>
    apiPut<void>(`/approvals/${id}/approve`, data),
  cancel: (id: number) => apiPut<void>(`/approvals/${id}/cancel`),
  getToApprove: (page = 1, size = 20) =>
    apiGet<PageResult<ApprovalDTO>>('/approvals/to-approve', { page, size }),
  getApprovalFlow: (id: number) =>
    apiGet<ApprovalFlowDTO>(`/approvals/${id}/flow`),
  escalate: (id: number, data: { reason: string; escalateToUserId?: number }) =>
    apiPut<void>(`/approvals/${id}/escalate`, data),
  getStatistics: () =>
    apiGet<ApprovalStatisticsDTO>('/approvals/statistics'),
};

export interface TestResultDTO {
  success: boolean;
  message: string;
  responseTimeMs: number;
}

export const dataSourceApi = {
  list: (page = 1, size = 20, keyword?: string) =>
    apiGet<PageResult<DataSourceDTO>>('/datasources', { page, size, keyword }),
  listAll: () => apiGet<DataSourceDTO[]>('/datasources/all'),
  getById: (id: number) => apiGet<DataSourceDTO>(`/datasources/${id}`),
  create: (data: DataSourceCreateDTO) => apiPost<void>('/datasources', data),
  update: (id: number, data: Partial<DataSourceCreateDTO>) => apiPut<void>(`/datasources/${id}`, data),
  delete: (id: number) => apiDelete<void>(`/datasources/${id}`),
  testConnection: (id: number) => apiPost<TestResultDTO>(`/datasources/${id}/test`),
};

export interface UserDTO {
  id: number;
  username: string;
  name: string;
  email: string | null;
  phone: string | null;
  department: string | null;
  avatar: string | null;
  status: number;
  createdAt: string;
  roles?: string[];
}

export const userApi = {
  list: (page = 1, size = 20, keyword?: string) =>
    apiGet<PageResult<UserDTO>>('/system/users', { page, size, keyword }),
  getById: (id: number) => apiGet<UserDTO>(`/system/users/${id}`),
  create: (data: UserCreateDTO) => apiPost<void>('/system/users', data),
  update: (id: number, data: Partial<UserCreateDTO>) => apiPut<void>(`/system/users/${id}`, data),
  delete: (id: number) => apiDelete<void>(`/system/users/${id}`),
  resetPassword: (id: number, newPassword: string) =>
    apiPut<void>(`/system/users/${id}/reset-password`, { newPassword }),
  changePassword: (data: { oldPassword: string; newPassword: string }) =>
    apiPut<void>('/system/users/change-password', data),
  updateProfile: (data: { name?: string; email?: string; phone?: string; department?: string; avatar?: string }) =>
    apiPut<void>('/system/users/profile', data),
  updateSettings: (data: { language?: string; theme?: string; notifications?: boolean }) =>
    apiPut<void>('/system/users/settings', data),
};

export interface RoleDTO {
  id: number;
  roleCode: string;
  roleName: string;
  description: string | null;
  createdAt: string;
}

export const roleApi = {
  list: (page = 1, size = 20, keyword?: string) =>
    apiGet<PageResult<RoleDTO>>('/system/roles', { page, size, keyword }),
  listAll: () => apiGet<RoleDTO[]>('/system/roles/all'),
  create: (data: RoleCreateDTO) => apiPost<void>('/system/roles', data),
  update: (id: number, data: Partial<RoleCreateDTO>) => apiPut<void>(`/system/roles/${id}`, data),
  delete: (id: number) => apiDelete<void>(`/system/roles/${id}`),
  updatePermissions: (id: number, permissionIds: number[]) =>
    apiPut<void>(`/system/roles/${id}/permissions`, { permissionIds }),
};

export interface OrganizationDTO {
  id: number;
  orgCode: string;
  orgName: string;
  parentId: number | null;
  parentName: string | null;
  orgLevel: number;
  sortOrder: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface OrganizationCreateDTO {
  orgCode: string;
  orgName: string;
  parentId?: number;
  orgLevel?: number;
  sortOrder?: number;
}

export const organizationApi = {
  list: () => apiGet<OrganizationDTO[]>('/organization'),
  getById: (id: number) => apiGet<OrganizationDTO>(`/organization/${id}`),
  create: (data: OrganizationCreateDTO) => apiPost<void>('/organization', data),
  update: (id: number, data: Partial<OrganizationCreateDTO>) => apiPut<void>(`/organization/${id}`, data),
  delete: (id: number) => apiDelete<void>(`/organization/${id}`),
  export: () => {
    window.open('/api/v1/organization/export', '_blank');
  },
  import: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    await apiClient.post('/organization/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};
