import { apiGet, apiPost, apiPut, apiDelete, PageResult } from './api';

export interface MetricQueryParams {
  page?: number;
  size?: number;
  keyword?: string;
  metricType?: string;
  businessDomain?: string;
  lifecycle?: string;
  category?: string;
  tagId?: number;
  dimensionId?: number;
  sortBy?: string;
  sortOrder?: string;
}

export interface MetricDTO {
  id: number;
  metricCode: string;
  metricName: string;
  aliasName: string | null;
  metricType: string;
  businessDomain: string;
  timePeriod: string | null;
  organization: string | null;
  device: string | null;
  equipment: string | null;
  sqlQuery: string | null;
  sqlCalculate: string | null;
  category: string | null;
  description: string | null;
  unit: string | null;
  lifecycle: string;
  dataReliability: string;
  businessOwner: string | null;
  technicalOwner: string | null;
  dataSteward: string | null;
  currentVersion: string | null;
  viewCount: number;
  subscribeCount: number;
  status: number;
  createdAt: string;
  updatedAt: string | null;
  tagIds: number[] | null;
  tagNames: string[] | null;
  dimensionIds: number[] | null;
  dimensionNames: string[] | null;
  relatedAtomicMetricIds: number[] | null;
  rating?: number;
  ratingCount?: number;
}

export interface MetricCreateParams {
  metricCode: string;
  metricName: string;
  aliasName?: string;
  metricType?: string;
  businessDomain: string;
  timePeriod?: string;
  organization?: string;
  device?: string;
  equipment?: string;
  sqlQuery?: string;
  sqlCalculate?: string;
  category?: string;
  description?: string;
  unit?: string;
  lifecycle?: string;
  dataReliability?: string;
  businessOwner?: string;
  technicalOwner?: string;
  dataSteward?: string;
  tagIds?: number[];
  dimensionIds?: number[];
  relatedAtomicMetricIds?: number[];
}

export interface MetricVersionDTO {
  id: string;
  version: string;
  metricCode: string;
  metricName: string;
  operator: {
    id: string;
    name: string;
    department: string;
  };
  operation: 'create' | 'update' | 'rollback';
  changes: {
    field: string;
    oldValue?: string;
    newValue: string;
  }[];
  comment?: string;
  createdAt: string;
  isCurrent: boolean;
}

export const metricApi = {
  list: (params: MetricQueryParams) => apiGet<PageResult<MetricDTO>>('/metrics', params),
  getById: (id: number) => apiGet<MetricDTO>(`/metrics/${id}`),
  create: (data: MetricCreateParams) => apiPost<void>('/metrics', data),
  update: (id: number, data: Partial<MetricCreateParams>) => apiPut<void>(`/metrics/${id}`, data),
  delete: (id: number) => apiDelete<void>(`/metrics/${id}`),
  batchClassify: (data: { metricIds: number[]; businessDomain?: string; category?: string }) =>
    apiPut<void>('/metrics/batch/classify', data),
  batchTag: (data: { metricIds: number[]; tagIds: number[]; replace?: boolean }) =>
    apiPut<void>('/metrics/batch/tag', data),
  batchDelete: (ids: number[]) => apiDelete<void>('/metrics/batch', ids),
  updateLifecycle: (id: number, data: { lifecycle: string; reason?: string }) =>
    apiPut<void>(`/metrics/${id}/lifecycle`, data),
  subscribe: (id: number) => apiPost<void>(`/metrics/${id}/subscribe`),
  getVersions: (metricId: number) => apiGet<{ metricId: number; currentVersion: string; versions: MetricVersionDTO[] }>(`/metrics/${metricId}/versions`),
  rollback: (metricId: number, versionId: string) => apiPost<void>(`/metrics/${metricId}/rollback/${versionId}`),
  submitRating: (metricId: number, data: { score: number; comment: string }) =>
    apiPost<void>(`/metrics/${metricId}/ratings`, data),
  getMyRatings: () =>
    apiGet<Record<string, unknown>[]>('/metrics/ratings/my'),
  getTrend: (id: number) =>
    apiGet<number[]>(`/metrics/${id}/trend`),
};

export interface DimensionDTO {
  id: number;
  dimensionCode: string;
  dimensionName: string;
  description: string | null;
  parentId: number;
  sortOrder: number;
  createdAt: string;
  children?: DimensionDTO[];
}

export const dimensionApi = {
  tree: () => apiGet<DimensionDTO[]>('/dimensions/tree'),
  listAll: () => apiGet<DimensionDTO[]>('/dimensions'),
  getById: (id: number) => apiGet<DimensionDTO>(`/dimensions/${id}`),
  create: (data: Record<string, unknown>) => apiPost<void>('/dimensions', data),
  update: (id: number, data: Record<string, unknown>) => apiPut<void>(`/dimensions/${id}`, data),
  delete: (id: number) => apiDelete<void>(`/dimensions/${id}`),
};

export interface TagDTO {
  id: number;
  tagCode: string;
  tagName: string;
  aliasName: string | null;
  description: string | null;
  createdAt: string;
  metricCount: number;
}

export const tagApi = {
  listAll: () => apiGet<TagDTO[]>('/tags'),
  getById: (id: number) => apiGet<TagDTO>(`/tags/${id}`),
  create: (data: Record<string, unknown>) => apiPost<void>('/tags', data),
  update: (id: number, data: Record<string, unknown>) => apiPut<void>(`/tags/${id}`, data),
  delete: (id: number) => apiDelete<void>(`/tags/${id}`),
};

export interface MetricProfileDTO extends MetricDTO {
  qualityScore?: number;
  relatedAtomicMetricNames?: string[];
  versions?: { version: string; changeLog: string; operator: string; createdAt: string }[];
  lineages?: { metricId: number; metricCode: string; metricName: string; relationType: string }[];
  consumption?: {
    viewCount: number;
    subscribeCount: number;
    apiCallCount: number;
    reportCount: number;
  };
}

export interface CatalogDTO {
  categories: { name: string; count: number; metrics: MetricDTO[] }[];
  hotMetrics: MetricDTO[];
  recentMetrics: MetricDTO[];
  statistics: { total: number; atomicCount: number; derivedCount: number; runningCount: number };
}

export const catalogApi = {
  getCatalog: () => apiGet<CatalogDTO>('/metrics/catalog'),
  search: (params: MetricQueryParams) => apiGet<PageResult<MetricDTO>>('/metrics/catalog/search', params),
  getProfile: (id: number) => apiGet<MetricProfileDTO>(`/metrics/catalog/${id}/profile`),
  getStatistics: () => apiGet<Record<string, number>>('/metrics/catalog/statistics'),
  listDomains: () => apiGet<string[]>('/metrics/catalog/domains'),
  listCategories: () => apiGet<string[]>('/metrics/catalog/categories'),
  subscribe: (id: number) => apiPost<void>(`/metrics/catalog/${id}/subscribe`),
  unsubscribe: (id: number) => apiPost<void>(`/metrics/catalog/${id}/unsubscribe`),
};
