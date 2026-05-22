import { apiGet, apiPost } from './api';

export interface SemanticSyncStatus {
  lastSyncTime: string | null;
  syncedMetrics: number;
  syncedDimensions: number;
  syncedTags: number;
  superSonicAvailable: boolean;
}

export const semanticApi = {
  getSyncStatus: () =>
    apiGet<SemanticSyncStatus>('/semantic/sync/status'),

  syncMetric: (id: number) =>
    apiPost<void>(`/semantic/sync/metric/${id}`),

  syncDimension: (id: number) =>
    apiPost<void>(`/semantic/sync/dimension/${id}`),

  syncAllMetrics: () =>
    apiPost<void>('/semantic/sync/all?type=metrics'),

  syncAllDimensions: () =>
    apiPost<void>('/semantic/sync/all?type=dimensions'),

  syncAllTags: () =>
    apiPost<void>('/semantic/sync/all?type=tags'),

  syncDataSource: (dataSourceId: number, operation: string) =>
    apiPost<void>(`/semantic/sync/datasource/${dataSourceId}?operation=${operation}`),

  getSemanticDiff: () =>
    apiGet<Record<string, unknown>>('/semantic/sync/diff'),

  pullFromSuperSonic: () =>
    apiPost<void>('/semantic/sync/pull'),

  initSuperSonic: () =>
    apiPost<void>('/semantic/sync/init'),

  pullMetrics: () =>
    apiPost<void>('/semantic/sync/pull/metrics'),

  pullDimensions: () =>
    apiPost<void>('/semantic/sync/pull/dimensions'),

  syncBidirectional: (metricId: number) =>
    apiPost<void>(`/semantic/bidirectional/${metricId}`),

  fullBidirectionalSync: () =>
    apiPost<void>('/semantic/bidirectional/full'),
};
