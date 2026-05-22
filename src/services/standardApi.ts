import { apiGet, apiPost, apiPut, apiDelete } from './api';

export interface StandardDTO {
  id: number;
  standardType: string;
  name: string;
  pattern: string;
  formula: string;
  caliberDesc: string;
  unit: string;
  example: string;
  description: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const standardApi = {
  list: (type?: string) =>
    apiGet<StandardDTO[]>('/standards', type ? { type } : undefined),
  create: (data: Record<string, unknown>) =>
    apiPost<void>('/standards', data),
  update: (id: number, data: Record<string, unknown>) =>
    apiPut<void>(`/standards/${id}`, data),
  delete: (id: number) =>
    apiDelete<void>(`/standards/${id}`),
};
