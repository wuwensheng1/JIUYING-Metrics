import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
}));

const mockNl2SqlResponse = {
  intent: 'metric_query',
  sql: 'SELECT SUM(amount) FROM sales',
  result: [{ 销售额: 1000 }],
  interpretation: '查询完成',
  steps: [],
  columns: ['销售额'],
};

vi.mock('../aiApi', () => ({
  aiApi: {
    nl2Sql: vi.fn(() => Promise.resolve(mockNl2SqlResponse)),
    executeQuery: vi.fn(() => Promise.resolve({
      querySql: 'SELECT 1',
      results: [],
      columns: [],
      queryState: 'success',
    })),
    suggest: vi.fn(() => Promise.resolve({ suggestions: ['今日销售额'], parseOptions: [] })),
  },
}));

import { nl2sqlService } from '../nl2sqlService';
import { aiApi } from '../aiApi';

describe('nl2sqlService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('analyzeIntent', () => {
    it('returns intent with entities from API', async () => {
      const result = await nl2sqlService.analyzeIntent('今日销售额是多少');
      expect(result.intent).toBeDefined();
      expect(result.entities).toBeDefined();
    });

    it('falls back to local analysis when API fails', async () => {
      (aiApi.nl2Sql as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await nl2sqlService.analyzeIntent('今天的销售额是多少');
      expect(result.intent).toBe('time_query');
      expect(result.entities.time).toBeDefined();
      expect(result.entities.time!.type).toBe('今天');
    });

    it('recognizes region queries locally', async () => {
      (aiApi.nl2Sql as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await nl2sqlService.analyzeIntent('华东销售额多少');
      expect(result.entities.region).toBeDefined();
    });

    it('recognizes metric queries locally', async () => {
      (aiApi.nl2Sql as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await nl2sqlService.analyzeIntent('销售额是多少');
      expect(result.entities.metric).toBeDefined();
      expect(result.entities.metric!.type).toBe('销售额');
    });

    it('recognizes aggregation keywords locally', async () => {
      (aiApi.nl2Sql as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await nl2sqlService.analyzeIntent('销售额平均是多少');
      expect(result.entities.aggregation).toBeDefined();
      expect(result.entities.aggregation!.value).toBe('AVG');
    });

    it('returns general_query for unrecognized patterns', async () => {
      (aiApi.nl2Sql as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await nl2sqlService.analyzeIntent('随便说点什么');
      expect(result.intent).toBe('general_query');
    });
  });

  describe('generateSQL', () => {
    it('generates SQL from cached response', async () => {
      await nl2sqlService.analyzeIntent('今日销售额');
      const sql = await nl2sqlService.generateSQL({ intent: 'metric_query', entities: {}, metrics: [], dimensions: [], filters: [] });
      expect(sql.sql).toBeDefined();
      expect(sql.confidence).toBe(85);
    });

    it('generates SQL locally when no cache (processQuery failure clears cache)', async () => {
      (aiApi.nl2Sql as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('fail'));
      await nl2sqlService.processQuery('test');
      const intent = {
        intent: 'metric_query',
        entities: {
          time: { type: '今天', value: 'CURDATE()' },
          metric: { type: '销售额', value: 'amount' },
          aggregation: { type: '总和', value: 'SUM' },
        },
        metrics: ['销售额'],
        dimensions: [],
        filters: [],
      };
      const sql = await nl2sqlService.generateSQL(intent);
      expect(sql.sql).toContain('SUM');
      expect(sql.sql).toContain('sales');
    });

    it('handles TOP aggregation locally', async () => {
      (aiApi.nl2Sql as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('fail'));
      await nl2sqlService.processQuery('test');
      const intent = {
        intent: 'top_n',
        entities: {
          metric: { type: '销售额', value: 'amount' },
          aggregation: { type: 'TOP', value: 'TOP' },
        },
        metrics: ['销售额'],
        dimensions: [],
        filters: [],
      };
      const sql = await nl2sqlService.generateSQL(intent);
      expect(sql.sql).toContain('TOP');
      expect(sql.sql).toContain('ORDER BY');
    });

    it('handles dimension grouping locally', async () => {
      (aiApi.nl2Sql as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('fail'));
      await nl2sqlService.processQuery('test');
      const intent = {
        intent: 'region_metric',
        entities: {
          region: { type: '华东', value: 'region = "华东"' },
        },
        metrics: ['销售额'],
        dimensions: ['华东'],
        filters: [],
      };
      const sql = await nl2sqlService.generateSQL(intent);
      expect(sql.sql).toContain('GROUP BY');
      expect(sql.sql).toContain('region');
    });
  });

  describe('suggestQuestions', () => {
    it('returns suggestions from API', async () => {
      const result = await nl2sqlService.suggestQuestions('销售额');
      expect(Array.isArray(result)).toBe(true);
    });

    it('returns empty array when API fails', async () => {
      (aiApi.suggest as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await nl2sqlService.suggestQuestions('test');
      expect(result).toEqual([]);
    });
  });

  describe('processQuery', () => {
    it('returns complete result with steps', async () => {
      const result = await nl2sqlService.processQuery('今日销售额');
      expect(result.intent).toBeDefined();
      expect(result.sql).toBeDefined();
      expect(result.result).toBeDefined();
      expect(result.steps).toHaveLength(4);
      expect(result.steps[0].status).toBe('completed');
    });

    it('falls back to local processing when API fails', async () => {
      (aiApi.nl2Sql as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await nl2sqlService.processQuery('今天的销售额是多少');
      expect(result.intent).toBeDefined();
      expect(result.intent.intent).toBe('time_query');
      expect(result.steps).toHaveLength(4);
      expect(result.steps[0].status).toBe('completed');
    });
  });
});
