import { apiGet, apiPost, apiPut, apiDelete, PageResult } from './api';

export interface AlertRuleDTO {
  id: number;
  ruleName: string;
  metricId: number;
  metricName: string;
  conditionType: string;
  operator: string;
  threshold: number;
  level: string;
  notifyMethod: string;
  notifyUsers: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface AlertHistoryDTO {
  id: number;
  ruleId: number;
  ruleName: string;
  metricName: string;
  alertValue: number;
  threshold: number;
  level: string;
  status: string;
  handler: string;
  handleNote: string;
  alertTime: string;
  handleTime: string;
}

export interface AlertHistoryQueryParams {
  page?: number;
  size?: number;
  status?: string;
  level?: string;
  ruleId?: number;
}

export interface AlertStatisticsDTO {
  totalAlerts: number;
  unhandledCount: number;
  todayCount: number;
  levelStats: {
    critical: number;
    warning: number;
    info: number;
  };
}

export interface AlertRecentDTO {
  id: number;
  ruleId: number;
  ruleName: string;
  metricName: string;
  alertValue: number;
  threshold: number;
  level: string;
  status: string;
  alertTime: string;
}

export const alertApi = {
  listRules: () =>
    apiGet<PageResult<AlertRuleDTO>>('/alert/rules'),
  createRule: (data: Record<string, unknown>) =>
    apiPost<void>('/alert/rules', data),
  updateRule: (id: number, data: Record<string, unknown>) =>
    apiPut<void>(`/alert/rules/${id}`, data),
  deleteRule: (id: number) =>
    apiDelete<void>(`/alert/rules/${id}`),
  listHistory: (params: AlertHistoryQueryParams) =>
    apiGet<PageResult<AlertHistoryDTO>>('/alert/history', params),
  handleAlert: (id: number, data: { status: string; handler?: string; handleNote?: string }) =>
    apiPut<void>(`/alert/history/${id}/handle`, data),
  check: () =>
    apiPost<void>('/alert/check'),
  batchHandle: (data: { ids: number[]; status: string; handler?: string; handleNote?: string }) =>
    apiPost<void>('/alert/history/batch-handle', data),
  processEscalation: (data: { alertId: number; escalateTo: string; reason: string }) =>
    apiPost<void>('/alert/escalation/process', data),
  getStatistics: () =>
    apiGet<AlertStatisticsDTO>('/alert/statistics'),
  getRecent: (params?: { metricCode?: string; limit?: number }) =>
    apiGet<AlertRecentDTO[]>('/alert/recent', params || { limit: 10 }),
};
