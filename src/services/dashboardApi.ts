import { apiGet, apiPost, apiPut, apiDelete, PageResult } from './api';

export interface DashboardDTO {
  id: number;
  name: string;
  description: string | null;
  layout: string | null;
  cards: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface DashboardCreateDTO {
  name: string;
  description?: string;
  layout?: string;
  cards?: string;
}

export const dashboardApi = {
  list: () => apiGet<DashboardDTO[]>('/dashboard/list'),
  getById: (id: number) => apiGet<DashboardDTO>(`/dashboard/${id}`),
  create: (data: DashboardCreateDTO) => apiPost<void>('/dashboard', data),
  updateLayout: (id: number, data: { layout: string }) =>
    apiPut<void>(`/dashboard/${id}/layout`, data),
  updateCards: (id: number, data: { cards: string }) =>
    apiPut<void>(`/dashboard/${id}/cards`, data),
  delete: (id: number) => apiDelete<void>(`/dashboard/${id}`),
};
