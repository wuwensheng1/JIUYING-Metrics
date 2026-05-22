import { apiGet, apiPost, PageResult } from './api';

export interface MetricApplyDTO {
  id: number;
  metricCode: string | null;
  metricName: string | null;
  applyType: string;
  reason: string | null;
  status: string;
  applicantId: number;
  applicantName: string | null;
  approverComment: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface MetricApplyCreateDTO {
  metricCode?: string;
  metricName?: string;
  applyType: string;
  reason: string;
}

export const metricApplyApi = {
  submitApply: (data: MetricApplyCreateDTO) =>
    apiPost<void>('/metric-apply', data),
  listMyApplies: (page = 1, size = 20) =>
    apiGet<PageResult<MetricApplyDTO>>('/metric-apply/my', { page, size }),
  listPendingApplies: (page = 1, size = 20) =>
    apiGet<PageResult<MetricApplyDTO>>('/metric-apply/pending', { page, size }),
  getApply: (id: number) =>
    apiGet<MetricApplyDTO>(`/metric-apply/${id}`),
  approve: (id: number, data: { comment?: string }) =>
    apiPost<void>(`/metric-apply/${id}/approve`, data),
  reject: (id: number, data: { comment?: string }) =>
    apiPost<void>(`/metric-apply/${id}/reject`, data),
};
