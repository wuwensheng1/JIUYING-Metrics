import { apiGet, apiPost } from './api';

export interface DorisTableInfo {
  tableName: string;
  engine: string | null;
  rowCount: number | null;
  dataSize: number | null;
  columns: DorisColumnDef[] | null;
  partitionInfo: DorisPartitionInfo | null;
  distributionInfo: DorisDistributionInfo | null;
}

export interface DorisColumnDef {
  name: string;
  type: string;
  comment: string;
  nullable: boolean;
  isKey: boolean;
}

export interface DorisPartitionInfo {
  type: string;
  partitionColumn: string | null;
  partitions: DorisPartitionRange[] | null;
}

export interface DorisPartitionRange {
  name: string;
  start: string;
  end: string;
}

export interface DorisDistributionInfo {
  type: string;
  bucketColumns: string[] | null;
  buckets: number;
}

export interface DorisTableDetail {
  tableName: string;
  engine: string | null;
  rowCount: number | null;
  dataSize: number | null;
  columns: DorisColumnDef[];
  partitionType: string;
  partitionColumn: string | null;
  replicationNum: number;
  bucketColumns: string[];
  buckets: number;
  database: string;
  lastUpdateTime: string;
}

export interface DorisCreateTableRequest {
  dataSourceId: number;
  tableName: string;
  columns: { name: string; type: string }[];
}

export interface DorisStreamLoadRequest {
  dataSourceId: number;
  tableName: string;
  data: string;
  format: 'CSV' | 'JSON';
}

export interface DorisQueryStats {
  activeQueries: number;
  totalQueries: number;
  avgQueryTimeMs: number;
  totalScanRows: number;
  totalScanBytes: number;
}

export const dorisApi = {
  listTables: (dataSourceId: number) =>
    apiGet<DorisTableInfo[]>(`/datasource/doris/${dataSourceId}/tables`),

  getTableDetail: (dataSourceId: number, tableName: string) =>
    apiGet<DorisTableInfo>(`/datasource/doris/${dataSourceId}/table/${tableName}`),

  createTable: (request: DorisCreateTableRequest) =>
    apiPost<void>(`/datasource/doris/${request.dataSourceId}/create-table`, request),

  streamLoad: (request: DorisStreamLoadRequest) =>
    apiPost<number>(`/datasource/doris/${request.dataSourceId}/stream-load`, {
      tableName: request.tableName,
      csvData: request.data,
    }),

  getQueryStats: (dataSourceId: number) =>
    apiGet<DorisQueryStats>(`/datasource/doris/${dataSourceId}/query-stats`),
};
