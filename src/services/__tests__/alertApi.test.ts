import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { alertApi } from '../alertApi';

describe('alertApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('listRules calls GET /alert/rules', async () => {
    await alertApi.listRules();
    expect(apiGet).toHaveBeenCalledWith('/alert/rules');
  });

  it('createRule calls POST /alert/rules with data', async () => {
    const data = { ruleName: 'test rule', metricId: 1 };
    await alertApi.createRule(data);
    expect(apiPost).toHaveBeenCalledWith('/alert/rules', data);
  });

  it('updateRule calls PUT /alert/rules/:id with data', async () => {
    const data = { ruleName: 'updated rule' };
    await alertApi.updateRule(1, data);
    expect(apiPut).toHaveBeenCalledWith('/alert/rules/1', data);
  });

  it('deleteRule calls DELETE /alert/rules/:id', async () => {
    await alertApi.deleteRule(1);
    expect(apiDelete).toHaveBeenCalledWith('/alert/rules/1');
  });

  it('listHistory calls GET /alert/history with params', async () => {
    const params = { page: 1, size: 10 };
    await alertApi.listHistory(params);
    expect(apiGet).toHaveBeenCalledWith('/alert/history', params);
  });

  it('handleAlert calls PUT /alert/history/:id/handle', async () => {
    const data = { status: 'handled', handler: 'admin' };
    await alertApi.handleAlert(1, data);
    expect(apiPut).toHaveBeenCalledWith('/alert/history/1/handle', data);
  });

  it('check calls POST /alert/check', async () => {
    await alertApi.check();
    expect(apiPost).toHaveBeenCalledWith('/alert/check');
  });

  it('batchHandle calls POST /alert/history/batch-handle', async () => {
    const data = { ids: [1, 2, 3], status: 'handled', handler: 'admin' };
    await alertApi.batchHandle(data);
    expect(apiPost).toHaveBeenCalledWith('/alert/history/batch-handle', data);
  });

  it('processEscalation calls POST /alert/escalation/process', async () => {
    const data = { alertId: 1, escalateTo: 'manager', reason: 'critical' };
    await alertApi.processEscalation(data);
    expect(apiPost).toHaveBeenCalledWith('/alert/escalation/process', data);
  });

  it('getStatistics calls GET /alert/statistics', async () => {
    await alertApi.getStatistics();
    expect(apiGet).toHaveBeenCalledWith('/alert/statistics');
  });

  it('getRecent calls GET /alert/recent with params', async () => {
    await alertApi.getRecent({ metricCode: 'M001', limit: 5 });
    expect(apiGet).toHaveBeenCalledWith('/alert/recent', { metricCode: 'M001', limit: 5 });
  });

  it('getRecent uses default params when none provided', async () => {
    await alertApi.getRecent();
    expect(apiGet).toHaveBeenCalledWith('/alert/recent', { limit: 10 });
  });
});
