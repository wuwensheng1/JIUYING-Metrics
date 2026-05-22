import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { qualityApi } from '../qualityApi';

describe('qualityApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('listRules calls GET /quality/rules with params', async () => {
    const params = { page: 1, size: 10 };
    await qualityApi.listRules(params);
    expect(apiGet).toHaveBeenCalledWith('/quality/rules', params);
  });

  it('getRule calls GET /quality/rules/:id', async () => {
    await qualityApi.getRule(5);
    expect(apiGet).toHaveBeenCalledWith('/quality/rules/5');
  });

  it('createRule calls POST /quality/rules with data', async () => {
    const data = { ruleName: 'test rule', metricId: 1 };
    await qualityApi.createRule(data);
    expect(apiPost).toHaveBeenCalledWith('/quality/rules', data);
  });

  it('updateRule calls PUT /quality/rules/:id with data', async () => {
    const data = { ruleName: 'updated rule' };
    await qualityApi.updateRule(1, data);
    expect(apiPut).toHaveBeenCalledWith('/quality/rules/1', data);
  });

  it('deleteRule calls DELETE /quality/rules/:id', async () => {
    await qualityApi.deleteRule(1);
    expect(apiDelete).toHaveBeenCalledWith('/quality/rules/1');
  });

  it('listDetections calls GET /quality/detections with params', async () => {
    const params = { page: 1, size: 10, ruleId: 5 };
    await qualityApi.listDetections(params);
    expect(apiGet).toHaveBeenCalledWith('/quality/detections', params);
  });

  it('runDetection calls POST /quality/rules/:id/run', async () => {
    await qualityApi.runDetection(1);
    expect(apiPost).toHaveBeenCalledWith('/quality/rules/1/run');
  });

  it('runAllDetections calls POST /quality/detections/run-all', async () => {
    await qualityApi.runAllDetections();
    expect(apiPost).toHaveBeenCalledWith('/quality/detections/run-all');
  });

  it('checkCompliance calls POST /quality/check-compliance', async () => {
    const data = { metricIds: [1, 2, 3] };
    await qualityApi.checkCompliance(data);
    expect(apiPost).toHaveBeenCalledWith('/quality/check-compliance', data);
  });

  it('getTrend calls GET /quality/trend', async () => {
    await qualityApi.getTrend();
    expect(apiGet).toHaveBeenCalledWith('/quality/trend');
  });

  it('getRulesByMetric calls GET /quality/rules with metricId', async () => {
    await qualityApi.getRulesByMetric(5);
    expect(apiGet).toHaveBeenCalledWith('/quality/rules', { metricId: 5 });
  });
});
