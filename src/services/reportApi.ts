import { apiGet, apiPost, apiPut, apiDelete, PageResult } from './api';

export interface ReportDTO {
  id: number;
  name: string;
  type: string;
  metricIds: string;
  frequency: string;
  pushMethods: string;
  status: string;
  generatedAt: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReportTemplateDTO {
  id: string;
  name: string;
  description: string;
  metricCount: number;
  type: string;
}

export const reportApi = {
  list: (page = 1, size = 20) =>
    apiGet<PageResult<ReportDTO>>('/reports', { page, size }),
  getById: (id: number) =>
    apiGet<ReportDTO>(`/reports/${id}`),
  create: (data: Record<string, unknown>) =>
    apiPost<void>('/reports', data),
  update: (id: number, data: Record<string, unknown>) =>
    apiPut<void>(`/reports/${id}`, data),
  delete: (id: number) =>
    apiDelete<void>(`/reports/${id}`),
  generate: (id: number) =>
    apiPost<void>(`/reports/${id}/generate`),
  send: (id: number) =>
    apiPost<void>(`/reports/${id}/send`),
  listTemplates: () =>
    apiGet<ReportTemplateDTO[]>('/reports/templates'),
};
