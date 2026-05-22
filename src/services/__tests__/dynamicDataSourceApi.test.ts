import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiDelete } from '../api';
import { dynamicDataSourceApi } from '../dynamicDataSourceApi';

describe('dynamicDataSourceApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list calls GET /datasource/list', async () => {
    await dynamicDataSourceApi.list();
    expect(apiGet).toHaveBeenCalledWith('/datasource/list');
  });

  it('register calls POST /datasource/register', async () => {
    const data = { code: 'ds1', name: 'DS1', type: 'mysql', jdbcUrl: 'jdbc:mysql://localhost', username: 'root', password: 'pass' };
    await dynamicDataSourceApi.register(data);
    expect(apiPost).toHaveBeenCalledWith('/datasource/register', data);
  });

  it('testConnection calls POST /datasource/test', async () => {
    const data = { code: 'ds1', type: 'mysql', jdbcUrl: 'jdbc:mysql://localhost', username: 'root', password: 'pass' };
    await dynamicDataSourceApi.testConnection(data);
    expect(apiPost).toHaveBeenCalledWith('/datasource/test', data);
  });

  it('remove calls DELETE /datasource/:code', async () => {
    await dynamicDataSourceApi.remove('ds1');
    expect(apiDelete).toHaveBeenCalledWith('/datasource/ds1');
  });

  it('getStatus calls GET /datasource/status/:code', async () => {
    await dynamicDataSourceApi.getStatus('ds1');
    expect(apiGet).toHaveBeenCalledWith('/datasource/status/ds1');
  });

  it('executeQuery calls POST /datasource/query', async () => {
    const data = { dataSourceCode: 'ds1', sql: 'SELECT 1' };
    await dynamicDataSourceApi.executeQuery(data);
    expect(apiPost).toHaveBeenCalledWith('/datasource/query', data);
  });
});
