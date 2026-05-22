import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
}));

vi.mock('../systemApi', () => ({
  dataSourceApi: {
    testConnection: vi.fn(() => Promise.resolve({ success: true, message: 'OK', responseTimeMs: 50 })),
    list: vi.fn(() => Promise.resolve({ records: [], total: 0, page: 1, size: 20 })),
    getById: vi.fn(() => Promise.resolve({})),
    create: vi.fn(() => Promise.resolve()),
    update: vi.fn(() => Promise.resolve()),
    delete: vi.fn(() => Promise.resolve()),
  },
}));

import { dataSourceApi } from '../systemApi';
import { dataSourceService } from '../dataSourceService';

describe('dataSourceService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('testConnection', () => {
    it('returns success result when API succeeds', async () => {
      const result = await dataSourceService.testConnection({ type: 'mysql', host: 'localhost', port: 3306, username: 'root', id: 1 });
      expect(result.success).toBe(true);
      expect(result.latency).toBe(50);
    });

    it('returns failure when no id provided', async () => {
      const result = await dataSourceService.testConnection({ type: 'mysql', host: 'localhost', port: 3306, username: 'root' });
      expect(result.success).toBe(false);
    });

    it('returns failure when API fails', async () => {
      (dataSourceApi.testConnection as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await dataSourceService.testConnection({ type: 'mysql', host: 'localhost', port: 3306, username: 'root', id: 1 });
      expect(result.success).toBe(false);
    });
  });

  describe('listDataSources', () => {
    it('returns data sources from API', async () => {
      const result = await dataSourceService.listDataSources(1, 20);
      expect(result.records).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('returns empty result when API fails', async () => {
      (dataSourceApi.list as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await dataSourceService.listDataSources();
      expect(result.records).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe('getDataSourceById', () => {
    it('returns data source when found', async () => {
      const ds = { id: 1, sourceName: 'Test' };
      (dataSourceApi.getById as ReturnType<typeof vi.fn>).mockResolvedValueOnce(ds);
      const result = await dataSourceService.getDataSourceById(1);
      expect(result).toEqual(ds);
    });

    it('returns null when API fails', async () => {
      (dataSourceApi.getById as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Not found'));
      const result = await dataSourceService.getDataSourceById(999);
      expect(result).toBeNull();
    });
  });

  describe('checkHealth', () => {
    it('returns healthy status when latency is low', async () => {
      const result = await dataSourceService.checkHealth({ id: 1, sourceName: 'Test', sourceType: 'mysql', host: 'localhost', port: 3306, databaseName: 'test', username: 'root', status: 'active', description: null, extraConfig: null, lastTestTime: null, createdAt: '2024-01-01', updatedAt: '2024-01-01' });
      expect(result.status).toBe('healthy');
      expect(result.issues).toHaveLength(0);
    });

    it('returns warning status when latency is high', async () => {
      (dataSourceApi.testConnection as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true, message: 'OK', responseTimeMs: 500 });
      const result = await dataSourceService.checkHealth({ id: 1, sourceName: 'Test', sourceType: 'mysql', host: 'localhost', port: 3306, databaseName: 'test', username: 'root', status: 'active', description: null, extraConfig: null, lastTestTime: null, createdAt: '2024-01-01', updatedAt: '2024-01-01' });
      expect(result.status).toBe('warning');
      expect(result.issues).toContain('响应延迟较高');
    });

    it('returns error status when connection fails', async () => {
      (dataSourceApi.testConnection as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: false, message: 'Connection refused', responseTimeMs: 0 });
      const result = await dataSourceService.checkHealth({ id: 1, sourceName: 'Test', sourceType: 'mysql', host: 'localhost', port: 3306, databaseName: 'test', username: 'root', status: 'active', description: null, extraConfig: null, lastTestTime: null, createdAt: '2024-01-01', updatedAt: '2024-01-01' });
      expect(result.status).toBe('error');
    });

    it('returns error status when API throws', async () => {
      (dataSourceApi.testConnection as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await dataSourceService.checkHealth({ id: 1, sourceName: 'Test', sourceType: 'mysql', host: 'localhost', port: 3306, databaseName: 'test', username: 'root', status: 'active', description: null, extraConfig: null, lastTestTime: null, createdAt: '2024-01-01', updatedAt: '2024-01-01' });
      expect(result.status).toBe('error');
      expect(result.issues).toContain('无法获取数据源健康状态');
    });
  });

  describe('getTables', () => {
    it('returns empty array', async () => {
      const result = await dataSourceService.getTables('test');
      expect(result).toEqual([]);
    });
  });

  describe('previewData', () => {
    it('returns empty columns and rows', async () => {
      const result = await dataSourceService.previewData('test_table');
      expect(result.columns).toEqual([]);
      expect(result.rows).toEqual([]);
    });
  });
});
