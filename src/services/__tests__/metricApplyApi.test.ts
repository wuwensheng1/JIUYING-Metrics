import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { metricApplyApi } from '../metricApplyApi';

describe('metricApplyApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('submitApply calls POST /metric-apply', async () => {
    const data = { applyType: 'create', reason: 'Need new metric' };
    await metricApplyApi.submitApply(data);
    expect(apiPost).toHaveBeenCalledWith('/metric-apply', data);
  });

  it('listMyApplies calls GET /metric-apply/my', async () => {
    await metricApplyApi.listMyApplies(2, 10);
    expect(apiGet).toHaveBeenCalledWith('/metric-apply/my', { page: 2, size: 10 });
  });

  it('listPendingApplies calls GET /metric-apply/pending', async () => {
    await metricApplyApi.listPendingApplies(1, 20);
    expect(apiGet).toHaveBeenCalledWith('/metric-apply/pending', { page: 1, size: 20 });
  });

  it('getApply calls GET /metric-apply/:id', async () => {
    await metricApplyApi.getApply(5);
    expect(apiGet).toHaveBeenCalledWith('/metric-apply/5');
  });

  it('approve calls POST /metric-apply/:id/approve', async () => {
    const data = { comment: 'OK' };
    await metricApplyApi.approve(5, data);
    expect(apiPost).toHaveBeenCalledWith('/metric-apply/5/approve', data);
  });

  it('reject calls POST /metric-apply/:id/reject', async () => {
    const data = { comment: 'Not valid' };
    await metricApplyApi.reject(5, data);
    expect(apiPost).toHaveBeenCalledWith('/metric-apply/5/reject', data);
  });
});
