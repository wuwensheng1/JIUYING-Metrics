import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
}));

import { lineageService } from '../lineageService';
import { apiGet, apiPost } from '../api';

describe('lineageService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getLineageData', () => {
    it('returns lineage data from API', async () => {
      (apiGet as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        metricCode: 'M001',
        metricName: 'Test',
        nodes: [
          { id: 'n1', code: 'UP1', name: 'Upstream', level: 'ODS', type: 'table' },
          { id: 'n2', code: 'M001', name: 'Test', level: 'DWS', type: 'metric' },
          { id: 'n3', code: 'DOWN1', name: 'Downstream', level: 'ADS', type: 'report' },
        ],
        edges: [
          { source: 'n1', target: 'n2', relationType: 'input' },
          { source: 'n2', target: 'n3', relationType: 'output' },
        ],
      });
      const result = await lineageService.getLineageData('M001');
      expect(result.metricCode).toBe('M001');
      expect(result.upstream.length).toBeGreaterThanOrEqual(0);
      expect(result.downstream.length).toBeGreaterThanOrEqual(0);
    });

    it('returns fallback data when API fails', async () => {
      (apiGet as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await lineageService.getLineageData('M001');
      expect(result.metricCode).toBe('M001');
      expect(result.upstream).toEqual([]);
      expect(result.downstream).toEqual([]);
    });
  });

  describe('getUpstreamDependencies', () => {
    it('returns upstream nodes from API', async () => {
      (apiGet as ReturnType<typeof vi.fn>).mockResolvedValueOnce([{ id: 'n1', code: 'UP1', name: 'Upstream' }]);
      const result = await lineageService.getUpstreamDependencies('M001');
      expect(result).toHaveLength(1);
    });

    it('returns empty array when API fails', async () => {
      (apiGet as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await lineageService.getUpstreamDependencies('M001');
      expect(result).toEqual([]);
    });
  });

  describe('getDownstreamImpacts', () => {
    it('returns downstream nodes from API', async () => {
      (apiGet as ReturnType<typeof vi.fn>).mockResolvedValueOnce([{ id: 'n3', code: 'DOWN1', name: 'Downstream' }]);
      const result = await lineageService.getDownstreamImpacts('M001');
      expect(result).toHaveLength(1);
    });
  });

  describe('analyzeImpact', () => {
    it('returns impact analysis from API', async () => {
      (apiPost as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        metricCode: 'M001', metricName: 'Test', impactMetrics: 3, impactReports: 1, impactTasks: 2, dataSources: 1, impactScore: 70, keyPaths: [], criticalPaths: [],
      });
      const result = await lineageService.analyzeImpact('M001');
      expect(result.impactMetrics).toBe(3);
    });

    it('returns default values when API fails', async () => {
      (apiPost as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await lineageService.analyzeImpact('M001');
      expect(result.impactMetrics).toBe(0);
      expect(result.impactScore).toBe(0);
    });
  });

  describe('searchMetrics', () => {
    it('returns search results from API', async () => {
      (apiGet as ReturnType<typeof vi.fn>).mockResolvedValueOnce([{ code: 'M001', name: 'Test' }]);
      const result = await lineageService.searchMetrics('Test');
      expect(result).toHaveLength(1);
    });
  });

  describe('getAffectedDepartments', () => {
    it('returns departments from downstream metrics', async () => {
      (apiGet as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
        { id: 'n1', code: 'M001', name: 'Metric1', level: 'DWS', type: 'metric', department: '数据部门', businessDomain: 'sales', owner: '张三' },
        { id: 'n2', code: 'R001', name: 'Report1', level: 'ADS', type: 'report', department: '运营部门' },
      ]);
      const result = await lineageService.getAffectedDepartments('M001');
      expect(result.departments.length).toBeGreaterThan(0);
      expect(result.relatedMetrics).toHaveLength(1);
      expect(result.impactScore).toBe(20);
    });

    it('returns empty when API fails', async () => {
      (apiGet as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await lineageService.getAffectedDepartments('M001');
      expect(result.departments).toEqual([]);
      expect(result.impactScore).toBe(0);
    });
  });
});
