import { apiGet, apiPost, apiPut, apiDelete, PageResult } from './api';

export interface SchemaMappingDTO {
  id: number;
  term: string;
  standardTerm: string;
  category: string;
  metricCode?: string;
}

export interface SchemaMappingCreateParams {
  term: string;
  standardTerm: string;
  category: string;
}

export interface RewriteResultDTO {
  originalQuery: string;
  rewrittenQuery: string;
  mappings: SchemaMappingDTO[];
}

export const schemaMapperApi = {
  listMappings: () => apiGet<SchemaMappingDTO[]>('/schema-mapper/mappings'),
  mapTerm: (term: string) => apiGet<SchemaMappingDTO>('/schema-mapper/map', { term }),
  rewriteQuery: (query: string) => apiPost<RewriteResultDTO>('/schema-mapper/rewrite', { query }),
  addMapping: (data: SchemaMappingCreateParams) => apiPost<void>('/schema-mapper/mappings', data),
  updateMapping: (id: number, data: SchemaMappingCreateParams) => apiPut<void>(`/schema-mapper/mappings/${id}`, data),
  deleteMapping: (id: number) => apiDelete<void>(`/schema-mapper/mappings/${id}`),
  refreshCache: () => apiPost<void>('/schema-mapper/refresh'),
};
