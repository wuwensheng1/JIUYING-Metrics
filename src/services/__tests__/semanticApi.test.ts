import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost } from '../api';
import { semanticApi } from '../semanticApi';

describe('semanticApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getSyncStatus calls GET /semantic/sync/status', async () => {
    await semanticApi.getSyncStatus();
    expect(apiGet).toHaveBeenCalledWith('/semantic/sync/status');
  });

  it('syncMetric calls POST /semantic/sync/metric/:id', async () => {
    await semanticApi.syncMetric(5);
    expect(apiPost).toHaveBeenCalledWith('/semantic/sync/metric/5');
  });

  it('syncDimension calls POST /semantic/sync/dimension/:id', async () => {
    await semanticApi.syncDimension(3);
    expect(apiPost).toHaveBeenCalledWith('/semantic/sync/dimension/3');
  });

  it('syncAllMetrics calls POST /semantic/sync/all?type=metrics', async () => {
    await semanticApi.syncAllMetrics();
    expect(apiPost).toHaveBeenCalledWith('/semantic/sync/all?type=metrics');
  });

  it('syncAllDimensions calls POST /semantic/sync/all?type=dimensions', async () => {
    await semanticApi.syncAllDimensions();
    expect(apiPost).toHaveBeenCalledWith('/semantic/sync/all?type=dimensions');
  });

  it('syncAllTags calls POST /semantic/sync/all?type=tags', async () => {
    await semanticApi.syncAllTags();
    expect(apiPost).toHaveBeenCalledWith('/semantic/sync/all?type=tags');
  });

  it('syncDataSource calls POST /semantic/sync/datasource/:id', async () => {
    await semanticApi.syncDataSource(1, 'create');
    expect(apiPost).toHaveBeenCalledWith('/semantic/sync/datasource/1?operation=create');
  });

  it('getSemanticDiff calls GET /semantic/sync/diff', async () => {
    await semanticApi.getSemanticDiff();
    expect(apiGet).toHaveBeenCalledWith('/semantic/sync/diff');
  });

  it('pullFromSuperSonic calls POST /semantic/sync/pull', async () => {
    await semanticApi.pullFromSuperSonic();
    expect(apiPost).toHaveBeenCalledWith('/semantic/sync/pull');
  });

  it('initSuperSonic calls POST /semantic/sync/init', async () => {
    await semanticApi.initSuperSonic();
    expect(apiPost).toHaveBeenCalledWith('/semantic/sync/init');
  });

  it('pullMetrics calls POST /semantic/sync/pull/metrics', async () => {
    await semanticApi.pullMetrics();
    expect(apiPost).toHaveBeenCalledWith('/semantic/sync/pull/metrics');
  });

  it('pullDimensions calls POST /semantic/sync/pull/dimensions', async () => {
    await semanticApi.pullDimensions();
    expect(apiPost).toHaveBeenCalledWith('/semantic/sync/pull/dimensions');
  });

  it('syncBidirectional calls POST /semantic/bidirectional/:id', async () => {
    await semanticApi.syncBidirectional(5);
    expect(apiPost).toHaveBeenCalledWith('/semantic/bidirectional/5');
  });

  it('fullBidirectionalSync calls POST /semantic/bidirectional/full', async () => {
    await semanticApi.fullBidirectionalSync();
    expect(apiPost).toHaveBeenCalledWith('/semantic/bidirectional/full');
  });
});
