import { apiGet } from './api';

export interface MetricComparisonParams {
  metricCode: string;
  dimension?: string;
  mode?: string;
}

export interface MetricComparisonDTO {
  items: Record<string, unknown>[];
  insights?: { id: number; type: string; content: string }[];
}

export interface MetricDataParams {
  metricCode: string;
  startDate?: string;
  endDate?: string;
  dimension?: string;
}

export interface MetricDataDTO {
  items: Record<string, unknown>[];
}

export interface MetricTrendDTO {
  items: Record<string, unknown>[];
}

export interface MetricTrendParams {
  metricCode: string;
  months?: number;
  dimension?: string;
}

export const queryApi = {
  getMetricComparison: (params: MetricComparisonParams) =>
    apiGet<MetricComparisonDTO>('/query/metric-comparison', params),
  getMetricData: (params: MetricDataParams) =>
    apiGet<MetricDataDTO>('/query/metric-data', params),
  getMetricTrend: (params: MetricTrendParams) =>
    apiGet<MetricTrendDTO>('/query/metric-trend', params),
};
