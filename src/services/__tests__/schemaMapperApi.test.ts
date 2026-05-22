import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { schemaMapperApi } from '../schemaMapperApi';

describe('schemaMapperApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('listMappings calls GET /schema-mapper/mappings', async () => {
    await schemaMapperApi.listMappings();
    expect(apiGet).toHaveBeenCalledWith('/schema-mapper/mappings');
  });

  it('mapTerm calls GET /schema-mapper/map', async () => {
    await schemaMapperApi.mapTerm('销售额');
    expect(apiGet).toHaveBeenCalledWith('/schema-mapper/map', { term: '销售额' });
  });

  it('rewriteQuery calls POST /schema-mapper/rewrite', async () => {
    await schemaMapperApi.rewriteQuery('SELECT * FROM sales');
    expect(apiPost).toHaveBeenCalledWith('/schema-mapper/rewrite', { query: 'SELECT * FROM sales' });
  });

  it('addMapping calls POST /schema-mapper/mappings', async () => {
    const data = { term: '营收', standardTerm: '销售额', category: 'finance' };
    await schemaMapperApi.addMapping(data);
    expect(apiPost).toHaveBeenCalledWith('/schema-mapper/mappings', data);
  });

  it('updateMapping calls PUT /schema-mapper/mappings/:id', async () => {
    const data = { term: '营收', standardTerm: '收入', category: 'finance' };
    await schemaMapperApi.updateMapping(1, data);
    expect(apiPut).toHaveBeenCalledWith('/schema-mapper/mappings/1', data);
  });

  it('deleteMapping calls DELETE /schema-mapper/mappings/:id', async () => {
    await schemaMapperApi.deleteMapping(1);
    expect(apiDelete).toHaveBeenCalledWith('/schema-mapper/mappings/1');
  });

  it('refreshCache calls POST /schema-mapper/refresh', async () => {
    await schemaMapperApi.refreshCache();
    expect(apiPost).toHaveBeenCalledWith('/schema-mapper/refresh');
  });
});
