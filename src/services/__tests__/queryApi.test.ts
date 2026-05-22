import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { queryApi } from '../queryApi';

describe('queryApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getMetricComparison calls GET /query/metric-comparison', async () => {
    const params = { metricCode: 'M001', dimension: 'region', mode: 'absolute' };
    await queryApi.getMetricComparison(params);
    expect(apiGet).toHaveBeenCalledWith('/query/metric-comparison', params);
  });

  it('getMetricData calls GET /query/metric-data', async () => {
    const params = { metricCode: 'M001', startDate: '2024-01-01', endDate: '2024-01-31' };
    await queryApi.getMetricData(params);
    expect(apiGet).toHaveBeenCalledWith('/query/metric-data', params);
  });

  it('getMetricTrend calls GET /query/metric-trend', async () => {
    const params = { metricCode: 'M001', months: 6 };
    await queryApi.getMetricTrend(params);
    expect(apiGet).toHaveBeenCalledWith('/query/metric-trend', params);
  });
});
