import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { dorisApi } from '../dorisApi';

describe('dorisApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('listTables calls GET /datasource/doris/:id/tables', async () => {
    await dorisApi.listTables(1);
    expect(apiGet).toHaveBeenCalledWith('/datasource/doris/1/tables');
  });

  it('getTableDetail calls GET /datasource/doris/:id/table/:name', async () => {
    await dorisApi.getTableDetail(1, 'my_table');
    expect(apiGet).toHaveBeenCalledWith('/datasource/doris/1/table/my_table');
  });

  it('createTable calls POST /datasource/doris/:id/create-table', async () => {
    const request = { dataSourceId: 1, tableName: 'new_table', columns: [{ name: 'id', type: 'INT' }] };
    await dorisApi.createTable(request);
    expect(apiPost).toHaveBeenCalledWith('/datasource/doris/1/create-table', request);
  });

  it('streamLoad calls POST /datasource/doris/:id/stream-load', async () => {
    const request = { dataSourceId: 1, tableName: 'my_table', data: 'csv,data', format: 'CSV' as const };
    await dorisApi.streamLoad(request);
    expect(apiPost).toHaveBeenCalledWith('/datasource/doris/1/stream-load', {
      tableName: 'my_table',
      csvData: 'csv,data',
    });
  });

  it('getQueryStats calls GET /datasource/doris/:id/query-stats', async () => {
    await dorisApi.getQueryStats(1);
    expect(apiGet).toHaveBeenCalledWith('/datasource/doris/1/query-stats');
  });
});
