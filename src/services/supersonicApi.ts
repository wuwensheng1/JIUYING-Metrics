import { apiGet, apiPost, apiDelete } from './api';

export interface SuperSonicHealthStatus {
  superSonicAvailable: boolean;
  baseUrl: string;
  agentId: number;
}

export interface UserMappingDTO {
  id: number;
  localUserId: number;
  localUsername: string;
  supersonicUserId: number | null;
  supersonicUsername: string | null;
  syncStatus: string;
  lastSyncError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PermissionSyncResult {
  syncedCount: number;
  failedCount: number;
  details: string[];
}

export interface SchemaMapping {
  alias: string;
  standardName: string;
  metricCode: string;
  source: string;
}

export interface MetricParserPattern {
  name: string;
  pattern: string;
  description: string;
}

export interface SemanticDiff {
  localMetrics: number;
  superSonicMetrics: number;
  localDimensions: number;
  superSonicDimensions: number;
  missingInSuperSonic: string[];
  missingInLocal: string[];
}

export const supersonicApi = {
  getHealth: () =>
    apiGet<SuperSonicHealthStatus>('/query/health'),

  listUserMappings: () =>
    apiGet<UserMappingDTO[]>('/user-mapping/list'),

  syncUser: (userId: number) =>
    apiPost<UserMappingDTO>(`/user-mapping/sync/${userId}`),

  syncAllUsers: () =>
    apiPost<void>('/user-mapping/sync-all'),

  syncPermissions: () =>
    apiPost<PermissionSyncResult>('/data-permissions/sync'),

  getSchemaMappings: () =>
    apiGet<SchemaMapping[]>('/schema-mapper/mappings'),

  mapTerm: (term: string) =>
    apiGet<{ original: string; mapped: string; metricCode: string }>('/schema-mapper/map', { term }),

  rewriteQuery: (query: string) =>
    apiPost<{ original: string; rewritten: string }>('/schema-mapper/rewrite', { query }),

  addSchemaMapping: (mapping: { alias: string; standardName: string; metricCode: string }) =>
    apiPost<void>('/schema-mapper/mappings', mapping),

  refreshSchemaMappings: () =>
    apiPost<void>('/schema-mapper/refresh'),

  getParserPatterns: () =>
    apiGet<MetricParserPattern[]>('/metric-parser/patterns'),

  canParse: (question: string) =>
    apiGet<{ canParse: boolean; pattern: string | null }>('/metric-parser/can-parse', { question }),

  getSemanticDiff: () =>
    apiGet<SemanticDiff>('/semantic/sync/diff'),

  pullFromSuperSonic: () =>
    apiPost<void>('/semantic/sync/pull'),

  pullMetrics: () =>
    apiPost<void>('/semantic/sync/pull/metrics'),

  pullDimensions: () =>
    apiPost<void>('/semantic/sync/pull/dimensions'),

  listDynamicDataSources: () =>
    apiGet<Record<string, unknown>[]>('/datasource/list'),

  registerDataSource: (request: Record<string, unknown>) =>
    apiPost<void>('/datasource/register', request),

  testDataSource: (request: Record<string, unknown>) =>
    apiPost<{ success: boolean; message: string }>('/datasource/test', request),

  removeDataSource: (code: string) =>
    apiDelete<void>(`/datasource/${code}`),

  getDataSourceStatus: (code: string) =>
    apiGet<Record<string, unknown>>(`/datasource/status/${code}`),

  queryDataSource: (dataSourceCode: string, sql: string) =>
    apiPost<Record<string, unknown>[]>('/datasource/query', { dataSourceCode, sql }),
};
