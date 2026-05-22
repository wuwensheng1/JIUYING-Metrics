import { apiGet, apiPost, PageResult } from './api';

export interface AuditDTO {
  id: number;
  operator: string;
  operationType: string;
  targetObject: string;
  detail: string;
  ipAddress: string;
  createdAt: string;
}

export interface AuditQueryParams {
  operationType?: string;
  startTime?: string;
  endTime?: string;
  page?: number;
  size?: number;
}

export const auditApi = {
  listLogs: (params: AuditQueryParams) =>
    apiGet<PageResult<AuditDTO>>('/audit/logs', params),
  createLog: (data: Record<string, unknown>) =>
    apiPost<void>('/audit/logs', data),
};
