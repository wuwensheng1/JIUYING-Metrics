import { dataSourceApi, TestResultDTO, DataSourceCreateDTO } from './systemApi';
import { DataSourceDTO } from '@/types';

export interface ConnectionTestResult {
  success: boolean;
  message: string;
  latency?: number;
  version?: string;
  databaseSize?: string;
}

export interface TableInfo {
  name: string;
  rowCount: number;
  size: string;
  lastUpdate: string;
}

class DataSourceService {

  async testConnection(config: { type?: string; host: string; port: number; database?: string; username: string; id?: number }): Promise<ConnectionTestResult> {
    if (config.id) {
      try {
        const result: TestResultDTO = await dataSourceApi.testConnection(config.id);
        return {
          success: result.success,
          message: result.message,
          latency: result.responseTimeMs,
        };
      } catch (error) {
        console.error('[DataSourceService] testConnection failed:', error);
        return { success: false, message: '连接测试失败，请检查数据源配置' };
      }
    }
    return { success: false, message: '连接测试失败，请检查数据源配置' };
  }

  async listDataSources(page = 1, size = 20, keyword?: string): Promise<{
    records: DataSourceDTO[];
    total: number;
  }> {
    try {
      const result = await dataSourceApi.list(page, size, keyword);
      return {
        records: result.records,
        total: result.total,
      };
    } catch (error) {
      console.error('[DataSourceService] listDataSources failed:', error);
      return { records: [], total: 0 };
    }
  }

  async getDataSourceById(id: number): Promise<DataSourceDTO | null> {
    try {
      return await dataSourceApi.getById(id);
    } catch (error) {
      console.error('[DataSourceService] getDataSourceById failed:', error);
      return null;
    }
  }

  async createDataSource(data: DataSourceCreateDTO): Promise<void> {
    await dataSourceApi.create(data);
  }

  async updateDataSource(id: number, data: Partial<DataSourceCreateDTO>): Promise<void> {
    await dataSourceApi.update(id, data);
  }

  async deleteDataSource(id: number): Promise<void> {
    await dataSourceApi.delete(id);
  }

  async getTables(database: string): Promise<TableInfo[]> {
    return [];
  }

  async previewData(tableName: string, limit: number = 10): Promise<{
    columns: string[];
    rows: Record<string, string | number | null>[];
  }> {
    return { columns: [], rows: [] };
  }

  async checkHealth(datasource: DataSourceDTO): Promise<{
    status: 'healthy' | 'warning' | 'error';
    metrics: {
      latency: number;
      cpu: number;
      memory: number;
      connections: number;
      queriesPerSecond: number;
    };
    issues: string[];
  }> {
    try {
      const result = await dataSourceApi.testConnection(datasource.id);
      const latency = result.responseTimeMs;
      const issues: string[] = [];
      let status: 'healthy' | 'warning' | 'error' = 'healthy';

      if (latency > 200) {
        issues.push('响应延迟较高');
        status = 'warning';
      }
      if (!result.success) {
        issues.push(result.message);
        status = 'error';
      }

      return {
        status,
        metrics: {
          latency,
          cpu: 0,
          memory: 0,
          connections: 0,
          queriesPerSecond: 0,
        },
        issues,
      };
    } catch (error) {
      console.error('[DataSourceService] checkHealth failed:', error);
      return {
        status: 'error',
        metrics: { latency: 0, cpu: 0, memory: 0, connections: 0, queriesPerSecond: 0 },
        issues: ['无法获取数据源健康状态'],
      };
    }
  }

}

export const dataSourceService = new DataSourceService();
