import { apiGet, apiPost, apiDelete, PageResult } from './api';

export interface PipelineDefinition {
  id: number;
  name: string;
  description: string;
  sourceQuery: string;
  targetTable: string;
  dataSourceId: number;
  cronExpression: string;
  status: string;
  dsProcessCode: number | null;
  dsScheduleId: number | null;
  lastRunTime: string | null;
  createdAt: string;
}

export interface PipelineExecutionResult {
  pipelineId: number;
  status: string;
  message: string;
  rowsExtracted: number;
  rowsLoaded: number;
  durationMs: number;
  executedAt: string;
}

export interface ExecutionLog {
  id: number;
  taskId: number;
  status: string;
  startTime: string | null;
  endTime: string | null;
  durationMs: number | null;
  logContent: string | null;
}

export interface MetricCalculationResult {
  metricCode: string;
  metricName: string;
  dimensionType: string;
  dimensionValue: string;
  value: number;
  calculatedAt: string;
}

export interface CreatePipelineRequest {
  name: string;
  sourceQuery: string;
  targetTable: string;
  dataSourceId: number;
  cronExpression: string;
  description?: string;
}

export const pipelineApi = {
  list: (page = 1, size = 20) =>
    apiGet<PageResult<PipelineDefinition>>('/pipeline', { page, size }),
  getById: (id: number) =>
    apiGet<PipelineDefinition>(`/pipeline/${id}`),
  create: (data: CreatePipelineRequest) =>
    apiPost<PipelineDefinition>('/pipeline', data),
  delete: (id: number) =>
    apiDelete<void>(`/pipeline/${id}`),
  start: (id: number) =>
    apiPost<PipelineDefinition>(`/pipeline/${id}/start`),
  stop: (id: number) =>
    apiPost<PipelineDefinition>(`/pipeline/${id}/stop`),
  execute: (id: number) =>
    apiPost<PipelineExecutionResult>(`/pipeline/${id}/execute`),
  executeFull: (id: number, syncToDS = true) =>
    apiPost<PipelineExecutionResult>(`/pipeline/${id}/execute-full?syncToDS=${syncToDS}`),
  listLogs: (id: number) =>
    apiGet<ExecutionLog[]>(`/pipeline/${id}/logs`),
  calculateMetrics: (dataSourceId: number, metricCode?: string, startDate?: string, endDate?: string) =>
    apiGet<MetricCalculationResult[]>('/pipeline/metrics', { dataSourceId, metricCode, startDate, endDate }),
};
