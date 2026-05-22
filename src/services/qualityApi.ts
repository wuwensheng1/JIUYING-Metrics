import { apiGet, apiPost, apiPut, apiDelete, PageResult } from './api';

export interface QualityRuleDTO {
  id: number;
  ruleName: string;
  metricId: number;
  metricName: string;
  ruleType: string;
  frequency: string;
  status: string;
  config: string;
  createdAt: string;
  updatedAt: string;
}

export interface QualityDetectionDTO {
  id: number;
  ruleId: number;
  metricName: string;
  ruleName: string;
  result: string;
  detail: string;
  detectTime: string;
}

export interface QualityRuleQueryParams {
  page?: number;
  size?: number;
  keyword?: string;
  ruleType?: string;
  status?: string;
}

export interface DetectionQueryParams {
  page?: number;
  size?: number;
  ruleId?: number;
  result?: string;
}

export interface ComplianceCheckResult {
  metricId: number;
  metricName: string;
  metricCode: string;
  compliant: boolean;
  issues: Array<{
    rule: string;
    detail: string;
    severity: 'error' | 'warning';
  }>;
}

export interface TrendDataDTO {
  date: string;
  passRate: number;
}

export const qualityApi = {
  listRules: (params: QualityRuleQueryParams) =>
    apiGet<PageResult<QualityRuleDTO>>('/quality/rules', params),
  getRule: (id: number) =>
    apiGet<QualityRuleDTO>(`/quality/rules/${id}`),
  createRule: (data: Record<string, unknown>) =>
    apiPost<void>('/quality/rules', data),
  updateRule: (id: number, data: Record<string, unknown>) =>
    apiPut<void>(`/quality/rules/${id}`, data),
  deleteRule: (id: number) =>
    apiDelete<void>(`/quality/rules/${id}`),
  listDetections: (params: DetectionQueryParams) =>
    apiGet<PageResult<QualityDetectionDTO>>('/quality/detections', params),
  runDetection: (id: number) =>
    apiPost<void>(`/quality/rules/${id}/run`),
  runAllDetections: () =>
    apiPost<void>('/quality/detections/run-all'),
  checkCompliance: (data: Record<string, unknown>) =>
    apiPost<Record<string, unknown>>('/quality/check-compliance', data),
  getTrend: () =>
    apiGet<TrendDataDTO[]>('/quality/trend'),
  getRulesByMetric: (metricId: number) =>
    apiGet<PageResult<QualityRuleDTO>>('/quality/rules', { metricId }),
};
