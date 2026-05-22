import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { metricApi, dimensionApi, tagApi, catalogApi } from '../metricApi';

describe('metricApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list calls GET /metrics with params', async () => {
    const params = { page: 1, size: 10, keyword: 'test' };
    await metricApi.list(params);
    expect(apiGet).toHaveBeenCalledWith('/metrics', params);
  });

  it('getById calls GET /metrics/:id', async () => {
    await metricApi.getById(1);
    expect(apiGet).toHaveBeenCalledWith('/metrics/1');
  });

  it('create calls POST /metrics', async () => {
    const data = { metricCode: 'M001', metricName: 'Test', businessDomain: 'finance' };
    await metricApi.create(data);
    expect(apiPost).toHaveBeenCalledWith('/metrics', data);
  });

  it('update calls PUT /metrics/:id', async () => {
    const data = { metricName: 'Updated' };
    await metricApi.update(1, data);
    expect(apiPut).toHaveBeenCalledWith('/metrics/1', data);
  });

  it('delete calls DELETE /metrics/:id', async () => {
    await metricApi.delete(1);
    expect(apiDelete).toHaveBeenCalledWith('/metrics/1');
  });

  it('batchClassify calls PUT /metrics/batch/classify', async () => {
    const data = { metricIds: [1, 2], businessDomain: 'finance' };
    await metricApi.batchClassify(data);
    expect(apiPut).toHaveBeenCalledWith('/metrics/batch/classify', data);
  });

  it('batchTag calls PUT /metrics/batch/tag', async () => {
    const data = { metricIds: [1], tagIds: [10, 20], replace: true };
    await metricApi.batchTag(data);
    expect(apiPut).toHaveBeenCalledWith('/metrics/batch/tag', data);
  });

  it('batchDelete calls DELETE /metrics/batch', async () => {
    await metricApi.batchDelete([1, 2, 3]);
    expect(apiDelete).toHaveBeenCalledWith('/metrics/batch', [1, 2, 3]);
  });

  it('updateLifecycle calls PUT /metrics/:id/lifecycle', async () => {
    const data = { lifecycle: 'deprecated', reason: 'No longer needed' };
    await metricApi.updateLifecycle(1, data);
    expect(apiPut).toHaveBeenCalledWith('/metrics/1/lifecycle', data);
  });

  it('subscribe calls POST /metrics/:id/subscribe', async () => {
    await metricApi.subscribe(5);
    expect(apiPost).toHaveBeenCalledWith('/metrics/5/subscribe');
  });

  it('getVersions calls GET /metrics/:id/versions', async () => {
    await metricApi.getVersions(1);
    expect(apiGet).toHaveBeenCalledWith('/metrics/1/versions');
  });

  it('rollback calls POST /metrics/:id/rollback/:versionId', async () => {
    await metricApi.rollback(1, 'v1');
    expect(apiPost).toHaveBeenCalledWith('/metrics/1/rollback/v1');
  });

  it('submitRating calls POST /metrics/:id/ratings', async () => {
    const data = { score: 5, comment: 'Great' };
    await metricApi.submitRating(1, data);
    expect(apiPost).toHaveBeenCalledWith('/metrics/1/ratings', data);
  });

  it('getMyRatings calls GET /metrics/ratings/my', async () => {
    await metricApi.getMyRatings();
    expect(apiGet).toHaveBeenCalledWith('/metrics/ratings/my');
  });

  it('getTrend calls GET /metrics/:id/trend', async () => {
    await metricApi.getTrend(1);
    expect(apiGet).toHaveBeenCalledWith('/metrics/1/trend');
  });
});

describe('dimensionApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('tree calls GET /dimensions/tree', async () => {
    await dimensionApi.tree();
    expect(apiGet).toHaveBeenCalledWith('/dimensions/tree');
  });

  it('listAll calls GET /dimensions', async () => {
    await dimensionApi.listAll();
    expect(apiGet).toHaveBeenCalledWith('/dimensions');
  });

  it('getById calls GET /dimensions/:id', async () => {
    await dimensionApi.getById(5);
    expect(apiGet).toHaveBeenCalledWith('/dimensions/5');
  });

  it('create calls POST /dimensions', async () => {
    const data = { dimensionCode: 'D001', dimensionName: 'Test' };
    await dimensionApi.create(data);
    expect(apiPost).toHaveBeenCalledWith('/dimensions', data);
  });

  it('update calls PUT /dimensions/:id', async () => {
    const data = { dimensionName: 'Updated' };
    await dimensionApi.update(5, data);
    expect(apiPut).toHaveBeenCalledWith('/dimensions/5', data);
  });

  it('delete calls DELETE /dimensions/:id', async () => {
    await dimensionApi.delete(5);
    expect(apiDelete).toHaveBeenCalledWith('/dimensions/5');
  });
});

describe('tagApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('listAll calls GET /tags', async () => {
    await tagApi.listAll();
    expect(apiGet).toHaveBeenCalledWith('/tags');
  });

  it('getById calls GET /tags/:id', async () => {
    await tagApi.getById(5);
    expect(apiGet).toHaveBeenCalledWith('/tags/5');
  });

  it('create calls POST /tags', async () => {
    const data = { tagCode: 'T001', tagName: 'Test' };
    await tagApi.create(data);
    expect(apiPost).toHaveBeenCalledWith('/tags', data);
  });

  it('update calls PUT /tags/:id', async () => {
    const data = { tagName: 'Updated' };
    await tagApi.update(5, data);
    expect(apiPut).toHaveBeenCalledWith('/tags/5', data);
  });

  it('delete calls DELETE /tags/:id', async () => {
    await tagApi.delete(5);
    expect(apiDelete).toHaveBeenCalledWith('/tags/5');
  });
});

describe('catalogApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getCatalog calls GET /metrics/catalog', async () => {
    await catalogApi.getCatalog();
    expect(apiGet).toHaveBeenCalledWith('/metrics/catalog');
  });

  it('search calls GET /metrics/catalog/search', async () => {
    const params = { keyword: 'test' };
    await catalogApi.search(params);
    expect(apiGet).toHaveBeenCalledWith('/metrics/catalog/search', params);
  });

  it('getProfile calls GET /metrics/catalog/:id/profile', async () => {
    await catalogApi.getProfile(5);
    expect(apiGet).toHaveBeenCalledWith('/metrics/catalog/5/profile');
  });

  it('getStatistics calls GET /metrics/catalog/statistics', async () => {
    await catalogApi.getStatistics();
    expect(apiGet).toHaveBeenCalledWith('/metrics/catalog/statistics');
  });

  it('listDomains calls GET /metrics/catalog/domains', async () => {
    await catalogApi.listDomains();
    expect(apiGet).toHaveBeenCalledWith('/metrics/catalog/domains');
  });

  it('listCategories calls GET /metrics/catalog/categories', async () => {
    await catalogApi.listCategories();
    expect(apiGet).toHaveBeenCalledWith('/metrics/catalog/categories');
  });

  it('subscribe calls POST /metrics/catalog/:id/subscribe', async () => {
    await catalogApi.subscribe(1);
    expect(apiPost).toHaveBeenCalledWith('/metrics/catalog/1/subscribe');
  });

  it('unsubscribe calls POST /metrics/catalog/:id/unsubscribe', async () => {
    await catalogApi.unsubscribe(1);
    expect(apiPost).toHaveBeenCalledWith('/metrics/catalog/1/unsubscribe');
  });
});
