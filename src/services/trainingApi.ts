import { apiGet, apiPost, apiPut, apiDelete, PageResult } from './api';

export interface TrainingDTO {
  id: number;
  taskName: string;
  modelId: number;
  modelType: string;
  dataset: string;
  status: string;
  progress: number;
  epochs: number;
  currentEpoch: number;
  accuracy: number;
  loss: number;
  startTime: string;
  endTime: string;
  creator: string;
  createdAt: string;
  updatedAt: string;
}

export const trainingApi = {
  listTasks: (page = 1, size = 20) =>
    apiGet<PageResult<TrainingDTO>>('/training/tasks', { page, size }),
  getById: (id: number) =>
    apiGet<TrainingDTO>(`/training/tasks/${id}`),
  create: (data: Record<string, unknown>) =>
    apiPost<void>('/training/tasks', data),
  start: (id: number) =>
    apiPost<void>(`/training/tasks/${id}/start`),
  pause: (id: number) =>
    apiPut<void>(`/training/tasks/${id}/pause`),
  resume: (id: number) =>
    apiPut<void>(`/training/tasks/${id}/resume`),
  delete: (id: number) =>
    apiDelete<void>(`/training/tasks/${id}`),
};
