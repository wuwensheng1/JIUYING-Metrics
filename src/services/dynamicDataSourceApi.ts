import { apiGet, apiPost, apiDelete } from './api';

export interface DataSourceDTO {
  id: number;
  code: string;
  name: string;
  type: string;
  jdbcUrl: string;
  username: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface DataSourceRegisterParams {
  code: string;
  name: string;
  type: string;
  jdbcUrl: string;
  username: string;
  password: string;
}

export interface DataSourceTestParams {
  code: string;
  type: string;
  jdbcUrl: string;
  username: string;
  password: string;
}

export interface DataSourceStatusDTO {
  code: string;
  status: string;
  message: string;
  lastCheckedAt: string;
}

export interface QueryResultDTO {
  columns: string[];
  rows: Record<string, string | number | null>[];
  total: number;
}

export interface ExecuteQueryParams {
  dataSourceCode: string;
  sql: string;
}

export const dynamicDataSourceApi = {
  list: () => apiGet<DataSourceDTO[]>('/datasource/list'),
  register: (data: DataSourceRegisterParams) => apiPost<void>('/datasource/register', data),
  testConnection: (data: DataSourceTestParams) => apiPost<boolean>('/datasource/test', data),
  remove: (code: string) => apiDelete<void>(`/datasource/${code}`),
  getStatus: (code: string) => apiGet<DataSourceStatusDTO>(`/datasource/status/${code}`),
  executeQuery: (data: ExecuteQueryParams) => apiPost<QueryResultDTO>('/datasource/query', data),
};
