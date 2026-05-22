import { apiGet, apiPost, apiPut, apiDelete, PageResult } from './api';

export interface ModelDTO {
  id: number;
  name: string;
  modelType: string;
  version: string;
  status: string;
  accuracy: number;
  relatedMetrics: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export const modelApi = {
  list: (status?: string, page = 1, size = 20) =>
    apiGet<PageResult<ModelDTO>>('/models', { status, page, size }),
  getById: (id: number) =>
    apiGet<ModelDTO>(`/models/${id}`),
  create: (data: Record<string, unknown>) =>
    apiPost<void>('/models', data),
  update: (id: number, data: Record<string, unknown>) =>
    apiPut<void>(`/models/${id}`, data),
  delete: (id: number) =>
    apiDelete<void>(`/models/${id}`),
};
