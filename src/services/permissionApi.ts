import { apiGet, apiPost, apiPut, apiDelete } from './api';

export interface DataPermissionDTO {
  id: number;
  policyType: string;
  name: string;
  roleId: number;
  roleName: string;
  metricId: number;
  metricName: string;
  filterField: string;
  filterOperator: string;
  filterValue: string;
  fieldName: string;
  maskRule: string;
  replaceValue: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const permissionApi = {
  list: (type?: string) =>
    apiGet<DataPermissionDTO[]>('/data-permissions', type ? { type } : undefined),
  create: (data: Record<string, unknown>) =>
    apiPost<void>('/data-permissions', data),
  update: (id: number, data: Record<string, unknown>) =>
    apiPut<void>(`/data-permissions/${id}`, data),
  delete: (id: number) =>
    apiDelete<void>(`/data-permissions/${id}`),
  listPermissions: () =>
    apiGet<Record<string, unknown>[]>('/system/permissions'),
  createPermission: (data: Record<string, unknown>) =>
    apiPost<void>('/system/permissions', data),
  deletePermission: (id: number) =>
    apiDelete<void>(`/system/permissions/${id}`),
};
