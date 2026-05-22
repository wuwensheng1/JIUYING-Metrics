import { apiGet, apiPost, apiPut, apiDelete, PageResult } from './api';

export interface ScheduleTaskDTO {
  id: number;
  taskName: string;
  taskType: string;
  cronExpression: string;
  metricId: number;
  dataSourceId: number | null;
  dsProcessCode: number | null;
  dsScheduleId: number | null;
  config: string;
  status: string;
  lastRunTime: string;
  nextRunTime: string;
  creator: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleLogDTO {
  id: number;
  taskId: number;
  status: string;
  startTime: string;
  endTime: string;
  durationMs: number;
  logContent: string;
  createdAt: string;
}

export interface CreateScheduleRequest {
  taskName: string;
  taskType: string;
  cronExpression: string;
  metricId?: number;
  config?: string;
  creator?: string;
}

export interface UpdateScheduleRequest {
  taskName?: string;
  taskType?: string;
  cronExpression?: string;
  metricId?: number;
  config?: string;
}

export interface CronValidateResult {
  valid: boolean;
  cronExpression: string;
  errorMessage: string | null;
  nextExecutionTime: string | null;
}

export interface ScheduleStatisticsDTO {
  totalTasks: number;
  runningCount: number;
  stoppedCount: number;
  typeStats: Record<string, number>;
}

export const scheduleApi = {
  listTasks: (page = 1, size = 20) =>
    apiGet<PageResult<ScheduleTaskDTO>>('/schedule/tasks', { page, size }),
  getById: (id: number) =>
    apiGet<ScheduleTaskDTO>(`/schedule/tasks/${id}`),
  create: (data: CreateScheduleRequest) =>
    apiPost<void>('/schedule/tasks', data),
  update: (id: number, data: UpdateScheduleRequest) =>
    apiPut<void>(`/schedule/tasks/${id}`, data),
  delete: (id: number) =>
    apiDelete<void>(`/schedule/tasks/${id}`),
  start: (id: number) =>
    apiPut<void>(`/schedule/tasks/${id}/start`),
  stop: (id: number) =>
    apiPut<void>(`/schedule/tasks/${id}/stop`),
  listLogs: (taskId: number, page = 1, size = 20) =>
    apiGet<PageResult<ScheduleLogDTO>>(`/schedule/tasks/${taskId}/logs`, { page, size }),
  validateCron: (cronExpression: string) =>
    apiPost<CronValidateResult>('/schedule/cron/validate', { cronExpression }),
  getDependencies: (id: number) =>
    apiGet<ScheduleTaskDTO[]>(`/schedule/tasks/${id}/dependencies`),
  executeWithDeps: (id: number) =>
    apiPost<void>(`/schedule/tasks/${id}/execute-with-deps`),
  getStatistics: () =>
    apiGet<ScheduleStatisticsDTO>('/schedule/statistics'),
};
