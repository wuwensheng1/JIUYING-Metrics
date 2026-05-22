import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { auditApi } from '../auditApi';

describe('auditApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('listLogs calls GET /audit/logs with params', async () => {
    const params = { operationType: 'login', page: 1, size: 20 };
    await auditApi.listLogs(params);
    expect(apiGet).toHaveBeenCalledWith('/audit/logs', params);
  });

  it('listLogs works with empty params', async () => {
    await auditApi.listLogs({});
    expect(apiGet).toHaveBeenCalledWith('/audit/logs', {});
  });

  it('createLog calls POST /audit/logs', async () => {
    const data = { operator: 'admin', operationType: 'login' };
    await auditApi.createLog(data);
    expect(apiPost).toHaveBeenCalledWith('/audit/logs', data);
  });
});
