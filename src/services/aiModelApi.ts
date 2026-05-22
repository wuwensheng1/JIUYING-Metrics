import { apiGet, apiPost, apiPut, apiDelete, PageResult } from './api';

export interface AiModelDTO {
  id: number;
  modelName: string;
  modelType: string;
  version: string;
  status: string;
  accuracy?: number;
  versions?: Array<{
    version: string;
    status: string;
    accuracy: number;
    createdAt: string;
    description: string;
  }>;
  description?: string;
  metricBindings: Array<{
    metricId: number;
    metricName: string;
    bindingType: string;
    boundAt: string;
  }>;
  creator: string;
  createdAt: string;
  updatedAt: string;
}

export const aiModelApi = {
  list: (page = 1, size = 20) =>
    apiGet<PageResult<AiModelDTO>>('/ai/model/list', { page, size }),
  getById: (id: number) =>
    apiGet<AiModelDTO>(`/ai/model/${id}`),
  create: (data: Record<string, unknown>) =>
    apiPost<void>('/ai/model', data),
  update: (id: number, data: Record<string, unknown>) =>
    apiPut<void>(`/ai/model/${id}`, data),
  delete: (id: number) =>
    apiDelete<void>(`/ai/model/${id}`),
  bindMetric: (id: number, data: { metricId: number; bindingType: string }) =>
    apiPost<void>(`/ai/model/${id}/bind-metric`, data),
  unbindMetric: (id: number, metricId: number) =>
    apiDelete<void>(`/ai/model/${id}/bind-metric/${metricId}`),
  getMetricBindings: (id: number) =>
    apiGet<Array<Record<string, unknown>>>(`/ai/model/${id}/bindings`),
};
