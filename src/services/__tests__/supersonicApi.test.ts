import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiDelete } from '../api';
import { supersonicApi } from '../supersonicApi';

describe('supersonicApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getHealth calls GET /query/health', async () => {
    await supersonicApi.getHealth();
    expect(apiGet).toHaveBeenCalledWith('/query/health');
  });

  it('listUserMappings calls GET /user-mapping/list', async () => {
    await supersonicApi.listUserMappings();
    expect(apiGet).toHaveBeenCalledWith('/user-mapping/list');
  });

  it('syncUser calls POST /user-mapping/sync/:userId', async () => {
    await supersonicApi.syncUser(5);
    expect(apiPost).toHaveBeenCalledWith('/user-mapping/sync/5');
  });

  it('syncAllUsers calls POST /user-mapping/sync-all', async () => {
    await supersonicApi.syncAllUsers();
    expect(apiPost).toHaveBeenCalledWith('/user-mapping/sync-all');
  });

  it('syncPermissions calls POST /data-permissions/sync', async () => {
    await supersonicApi.syncPermissions();
    expect(apiPost).toHaveBeenCalledWith('/data-permissions/sync');
  });

  it('getSchemaMappings calls GET /schema-mapper/mappings', async () => {
    await supersonicApi.getSchemaMappings();
    expect(apiGet).toHaveBeenCalledWith('/schema-mapper/mappings');
  });

  it('mapTerm calls GET /schema-mapper/map', async () => {
    await supersonicApi.mapTerm('销售额');
    expect(apiGet).toHaveBeenCalledWith('/schema-mapper/map', { term: '销售额' });
  });

  it('rewriteQuery calls POST /schema-mapper/rewrite', async () => {
    await supersonicApi.rewriteQuery('SELECT * FROM sales');
    expect(apiPost).toHaveBeenCalledWith('/schema-mapper/rewrite', { query: 'SELECT * FROM sales' });
  });

  it('addSchemaMapping calls POST /schema-mapper/mappings', async () => {
    const mapping = { alias: '营收', standardName: '销售额', metricCode: 'M001' };
    await supersonicApi.addSchemaMapping(mapping);
    expect(apiPost).toHaveBeenCalledWith('/schema-mapper/mappings', mapping);
  });

  it('refreshSchemaMappings calls POST /schema-mapper/refresh', async () => {
    await supersonicApi.refreshSchemaMappings();
    expect(apiPost).toHaveBeenCalledWith('/schema-mapper/refresh');
  });

  it('getParserPatterns calls GET /metric-parser/patterns', async () => {
    await supersonicApi.getParserPatterns();
    expect(apiGet).toHaveBeenCalledWith('/metric-parser/patterns');
  });

  it('canParse calls GET /metric-parser/can-parse', async () => {
    await supersonicApi.canParse('今日销售额');
    expect(apiGet).toHaveBeenCalledWith('/metric-parser/can-parse', { question: '今日销售额' });
  });

  it('getSemanticDiff calls GET /semantic/sync/diff', async () => {
    await supersonicApi.getSemanticDiff();
    expect(apiGet).toHaveBeenCalledWith('/semantic/sync/diff');
  });

  it('pullFromSuperSonic calls POST /semantic/sync/pull', async () => {
    await supersonicApi.pullFromSuperSonic();
    expect(apiPost).toHaveBeenCalledWith('/semantic/sync/pull');
  });

  it('pullMetrics calls POST /semantic/sync/pull/metrics', async () => {
    await supersonicApi.pullMetrics();
    expect(apiPost).toHaveBeenCalledWith('/semantic/sync/pull/metrics');
  });

  it('pullDimensions calls POST /semantic/sync/pull/dimensions', async () => {
    await supersonicApi.pullDimensions();
    expect(apiPost).toHaveBeenCalledWith('/semantic/sync/pull/dimensions');
  });

  it('listDynamicDataSources calls GET /datasource/list', async () => {
    await supersonicApi.listDynamicDataSources();
    expect(apiGet).toHaveBeenCalledWith('/datasource/list');
  });

  it('registerDataSource calls POST /datasource/register', async () => {
    const request = { code: 'ds1', name: 'DS1' };
    await supersonicApi.registerDataSource(request);
    expect(apiPost).toHaveBeenCalledWith('/datasource/register', request);
  });

  it('testDataSource calls POST /datasource/test', async () => {
    const request = { code: 'ds1' };
    await supersonicApi.testDataSource(request);
    expect(apiPost).toHaveBeenCalledWith('/datasource/test', request);
  });

  it('removeDataSource calls DELETE /datasource/:code', async () => {
    await supersonicApi.removeDataSource('ds1');
    expect(apiDelete).toHaveBeenCalledWith('/datasource/ds1');
  });

  it('getDataSourceStatus calls GET /datasource/status/:code', async () => {
    await supersonicApi.getDataSourceStatus('ds1');
    expect(apiGet).toHaveBeenCalledWith('/datasource/status/ds1');
  });

  it('queryDataSource calls POST /datasource/query', async () => {
    await supersonicApi.queryDataSource('ds1', 'SELECT 1');
    expect(apiPost).toHaveBeenCalledWith('/datasource/query', { dataSourceCode: 'ds1', sql: 'SELECT 1' });
  });
});
