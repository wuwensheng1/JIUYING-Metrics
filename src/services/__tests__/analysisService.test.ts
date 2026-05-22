import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
}));

vi.mock('../aiApi', () => {
  const mockAiApi = {
    rootCauseAnalysis: vi.fn(() => Promise.resolve({
      metricData: [{ time: '2024-01-01', value: 100 }, { time: '2024-01-02', value: 120 }],
      drillDownData: [{ dimension: 'region', value: '华东', changeRate: 15, contribution: 0.6 }],
      factors: [{ name: '促销活动', impact: 60, direction: 'up', description: '促销导致销量增加' }],
      relatedMetrics: [{ metricName: '订单数', correlation: 0.85, trend: 'up' }],
      summary: '销售额上升主要受促销活动影响',
      recommendation: '建议持续关注促销效果',
    })),
    nl2Sql: vi.fn(() => Promise.resolve({
      intent: 'metric_query',
      sql: 'SELECT SUM(amount) FROM sales',
      result: [],
      interpretation: '查询完成',
      steps: [],
      columns: [],
    })),
    executeQuery: vi.fn(() => Promise.resolve({
      querySql: 'SELECT 1',
      results: [],
      columns: [],
      queryState: 'success',
    })),
    suggest: vi.fn(() => Promise.resolve({ suggestions: [], parseOptions: [] })),
  };
  return { aiApi: mockAiApi, __mockAiApi: mockAiApi };
});

import { apiGet } from '../api';
import { analysisService } from '../analysisService';

const mockAiApi = (await import('../aiApi') as any).__mockAiApi;

describe('analysisService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('detectAnomalies', () => {
    it('detects anomalies based on 2 standard deviations', () => {
      const data = [
        { date: '2024-01-01', value: 100, change: 0, anomaly: false },
        { date: '2024-01-02', value: 102, change: 2, anomaly: false },
        { date: '2024-01-03', value: 98, change: -2, anomaly: false },
        { date: '2024-01-04', value: 101, change: 1, anomaly: false },
        { date: '2024-01-05', value: 103, change: 2, anomaly: false },
        { date: '2024-01-06', value: 99, change: -4, anomaly: false },
        { date: '2024-01-07', value: 300, change: 201, anomaly: false },
      ];
      const result = analysisService.detectAnomalies(data);
      expect(result[6].anomaly).toBe(true);
      expect(result[0].anomaly).toBe(false);
    });

    it('returns empty array for empty input', () => {
      const result = analysisService.detectAnomalies([]);
      expect(result).toEqual([]);
    });

    it('marks no anomalies when all values are similar', () => {
      const data = [
        { date: '2024-01-01', value: 100, change: 0, anomaly: false },
        { date: '2024-01-02', value: 101, change: 1, anomaly: false },
        { date: '2024-01-03', value: 99, change: -1, anomaly: false },
      ];
      const result = analysisService.detectAnomalies(data);
      expect(result.every(r => !r.anomaly)).toBe(true);
    });

    it('detects low anomalies', () => {
      const data = [
        { date: '2024-01-01', value: 100, change: 0, anomaly: false },
        { date: '2024-01-02', value: 102, change: 2, anomaly: false },
        { date: '2024-01-03', value: 98, change: -2, anomaly: false },
        { date: '2024-01-04', value: 101, change: 1, anomaly: false },
        { date: '2024-01-05', value: 103, change: 2, anomaly: false },
        { date: '2024-01-06', value: 99, change: -4, anomaly: false },
        { date: '2024-01-07', value: -100, change: -199, anomaly: false },
      ];
      const result = analysisService.detectAnomalies(data);
      expect(result[6].anomaly).toBe(true);
    });
  });

  describe('fullAnalysis', () => {
    it('returns complete analysis result', async () => {
      const result = await analysisService.fullAnalysis('销售额', 30);
      expect(result.data).toBeDefined();
      expect(result.drillDown).toBeDefined();
      expect(result.factors).toBeDefined();
      expect(result.relatedMetrics).toBeDefined();
      expect(result.report).toBeDefined();
      expect(result.report.summary).toBeTruthy();
      expect(result.report.conclusions.length).toBeGreaterThan(0);
    });

    it('returns empty result when AI API fails', async () => {
      mockAiApi.rootCauseAnalysis.mockRejectedValueOnce(new Error('AI service unavailable'));
      const result = await analysisService.fullAnalysis('销售额', 30);
      expect(result.data).toEqual([]);
      expect(result.drillDown).toEqual([]);
      expect(result.factors).toEqual([]);
      expect(result.relatedMetrics).toEqual([]);
      expect(result.report.summary).toBe('');
    });

    it('caches root cause response for subsequent calls', async () => {
      await analysisService.fullAnalysis('销售额', 30);
      const drillDown = await analysisService.analyzeDrillDown('销售额', 'day');
      expect(drillDown.length).toBeGreaterThan(0);
    });
  });

  describe('generateMetricData', () => {
    it('returns data from API when available', async () => {
      (apiGet as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        metricCode: 'M001',
        metricName: 'Test',
        data: [
          { time: '2024-01-01', value: 100 },
          { time: '2024-01-02', value: 110 },
        ],
      });
      const result = await analysisService.generateMetricData(30, 'M001');
      expect(result).toHaveLength(2);
      expect(result[0].value).toBe(100);
      expect(result[1].change).toBeDefined();
    });

    it('calculates change as 0 when previous value is 0', async () => {
      (apiGet as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        metricCode: 'M001',
        metricName: 'Test',
        data: [
          { time: '2024-01-01', value: 0 },
          { time: '2024-01-02', value: 50 },
        ],
      });
      const result = await analysisService.generateMetricData(30, 'M001');
      expect(result[1].change).toBe(0);
    });

    it('returns cached root cause data when API returns empty', async () => {
      await analysisService.fullAnalysis('销售额', 30);
      (apiGet as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        metricCode: 'M001',
        metricName: 'Test',
        data: [],
      });
      const result = await analysisService.generateMetricData(30, 'M001');
      expect(result.length).toBeGreaterThan(0);
    });

    it('returns empty or cached data when API fails', async () => {
      (apiGet as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await analysisService.generateMetricData(30, 'M001');
      expect(Array.isArray(result)).toBe(true);
    });

    it('returns empty array when API returns data without data field', async () => {
      mockAiApi.rootCauseAnalysis.mockRejectedValueOnce(new Error('clear cache'));
      await analysisService.fullAnalysis('test', 30);
      (apiGet as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        metricCode: 'M001',
        metricName: 'Test',
      });
      const result = await analysisService.generateMetricData(30, 'M001');
      expect(result).toEqual([]);
    });
  });

  describe('analyzeDrillDown', () => {
    it('returns drill down data when cached', async () => {
      await analysisService.fullAnalysis('销售额', 30);
      const result = await analysisService.analyzeDrillDown('销售额', 'day');
      expect(result.length).toBeGreaterThan(0);
    });

    it('returns empty array when no cache', async () => {
      mockAiApi.rootCauseAnalysis.mockRejectedValueOnce(new Error('clear cache'));
      await analysisService.fullAnalysis('test', 30);
      const result = await analysisService.analyzeDrillDown('销售额', 'day');
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('analyzeFactors', () => {
    it('returns factors when cached', async () => {
      await analysisService.fullAnalysis('销售额', 30);
      const result = await analysisService.analyzeFactors('销售额', '2024-01-01');
      expect(result.length).toBeGreaterThan(0);
    });

    it('returns empty array when no cache', async () => {
      mockAiApi.rootCauseAnalysis.mockRejectedValueOnce(new Error('clear cache'));
      await analysisService.fullAnalysis('test', 30);
      const result = await analysisService.analyzeFactors('销售额', '2024-01-01');
      expect(result).toEqual([]);
    });
  });

  describe('analyzeRelatedMetrics', () => {
    it('returns related metrics when cached', async () => {
      await analysisService.fullAnalysis('销售额', 30);
      const result = await analysisService.analyzeRelatedMetrics('销售额');
      expect(result.length).toBeGreaterThan(0);
    });

    it('returns empty array when no cache', async () => {
      mockAiApi.rootCauseAnalysis.mockRejectedValueOnce(new Error('clear cache'));
      await analysisService.fullAnalysis('test', 30);
      const result = await analysisService.analyzeRelatedMetrics('销售额');
      expect(result).toEqual([]);
    });
  });

  describe('generateReport', () => {
    it('returns report when cached', async () => {
      await analysisService.fullAnalysis('销售额', 30);
      const result = await analysisService.generateReport('销售额', [], [], []);
      expect(result.summary).toBeTruthy();
      expect(result.conclusions.length).toBeGreaterThan(0);
    });

    it('returns empty report when no cache', async () => {
      mockAiApi.rootCauseAnalysis.mockRejectedValueOnce(new Error('clear cache'));
      await analysisService.fullAnalysis('test', 30);
      const result = await analysisService.generateReport('销售额', [], [], []);
      expect(result.summary).toBe('');
      expect(result.conclusions).toEqual([]);
      expect(result.suggestions).toEqual([]);
      expect(result.keyFindings).toEqual([]);
    });
  });

  describe('mapRootCauseToMetricData (via fullAnalysis)', () => {
    it('handles empty metricData', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [],
        drillDownData: [],
        factors: [],
        relatedMetrics: [],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.data).toEqual([]);
    });

    it('handles null metricData', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: null,
        drillDownData: [],
        factors: [],
        relatedMetrics: [],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.data).toEqual([]);
    });

    it('calculates change correctly for first data point', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [],
        relatedMetrics: [],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.data[0].change).toBe(0);
    });
  });

  describe('mapRootCauseToDrillDown (via fullAnalysis)', () => {
    it('handles empty drillDownData', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [],
        relatedMetrics: [],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.drillDown).toEqual([]);
    });

    it('marks anomaly when changeRate exceeds 30', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [{ dimension: 'region', value: '华东', changeRate: 50, contribution: 0.6 }],
        factors: [],
        relatedMetrics: [],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.drillDown[0].anomaly).toBe(true);
    });

    it('does not mark anomaly when changeRate is below 30', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [{ dimension: 'region', value: '华东', changeRate: 15, contribution: 0.6 }],
        factors: [],
        relatedMetrics: [],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.drillDown[0].anomaly).toBe(false);
    });

    it('uses value field when present', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [{ dimension: 'region', value: '华东', changeRate: 15, contribution: 0.6 }],
        factors: [],
        relatedMetrics: [],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.drillDown[0].dimension).toBe('华东');
    });

    it('uses dimension field when value is absent', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [{ dimension: 'region', changeRate: 15, contribution: 0.6 }],
        factors: [],
        relatedMetrics: [],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.drillDown[0].dimension).toBe('region');
    });
  });

  describe('mapRootCauseToFactors (via fullAnalysis)', () => {
    it('handles empty factors', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [],
        relatedMetrics: [],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.factors).toEqual([]);
    });

    it('maps up direction correctly', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [{ name: '促销', impact: 60, direction: 'up', description: 'test' }],
        relatedMetrics: [],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.factors[0].trend).toBe('up');
    });

    it('maps down direction correctly', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [{ name: '促销', impact: 60, direction: 'down', description: 'test' }],
        relatedMetrics: [],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.factors[0].trend).toBe('down');
    });

    it('maps other direction as stable', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [{ name: '促销', impact: 60, direction: 'flat', description: 'test' }],
        relatedMetrics: [],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.factors[0].trend).toBe('stable');
    });

    it('handles missing impact and description', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [{ name: '促销', direction: 'up' }],
        relatedMetrics: [],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.factors[0].impact).toBe(0);
      expect(result.factors[0].description).toBe('');
    });
  });

  describe('mapRootCauseToRelatedMetrics (via fullAnalysis)', () => {
    it('handles empty relatedMetrics', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [],
        relatedMetrics: [],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.relatedMetrics).toEqual([]);
    });

    it('maps up trend correctly', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [],
        relatedMetrics: [{ metricName: '订单数', correlation: 0.85, trend: 'up' }],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.relatedMetrics[0].trend).toBe('up');
    });

    it('maps down trend correctly', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [],
        relatedMetrics: [{ metricName: '订单数', correlation: 0.85, trend: 'down' }],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.relatedMetrics[0].trend).toBe('down');
    });

    it('maps other trend as down', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [],
        relatedMetrics: [{ metricName: '订单数', correlation: 0.85, trend: 'stable' }],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.relatedMetrics[0].trend).toBe('down');
    });

    it('handles missing correlation', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [],
        relatedMetrics: [{ metricName: '订单数', trend: 'up' }],
        summary: 'test',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.relatedMetrics[0].correlation).toBe(0);
    });
  });

  describe('mapRootCauseToReport (via fullAnalysis)', () => {
    it('generates report with recommendation', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [{ name: '促销', impact: 60, direction: 'up' }],
        relatedMetrics: [],
        summary: 'test summary',
        recommendation: 'test recommendation',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.report.suggestions).toHaveLength(3);
      expect(result.report.suggestions[0]).toBe('test recommendation');
    });

    it('generates report without recommendation', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [],
        relatedMetrics: [],
        summary: 'test summary',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.report.suggestions).toHaveLength(2);
    });

    it('generates report without factors', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [],
        relatedMetrics: [],
        summary: 'test summary',
        recommendation: 'rec',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.report.conclusions).toHaveLength(1);
      expect(result.report.keyFindings).toEqual([]);
    });

    it('generates keyFindings from factors', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [
          { name: '促销', impact: 60, direction: 'up' },
          { name: '季节', impact: 30, direction: 'up' },
        ],
        relatedMetrics: [],
        summary: 'test',
        recommendation: 'rec',
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.report.keyFindings).toHaveLength(2);
    });

    it('uses default summary when not provided', async () => {
      mockAiApi.rootCauseAnalysis.mockResolvedValueOnce({
        metricData: [{ time: '2024-01-01', value: 100 }],
        drillDownData: [],
        factors: [],
        relatedMetrics: [],
      });
      const result = await analysisService.fullAnalysis('test', 30);
      expect(result.report.summary).toBe('分析完成');
    });
  });
});
