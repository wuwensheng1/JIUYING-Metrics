import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

const mockAnalyzeIntent = vi.fn(() => Promise.resolve({
  intent: 'metric_query',
  entities: { metric: { type: '销售额', value: 'amount' } },
  metrics: ['销售额'],
  dimensions: [],
  filters: [],
}));

const mockGenerateSQL = vi.fn(() => Promise.resolve({
  sql: 'SELECT SUM(amount) FROM sales',
  confidence: 85,
}));

const mockExecuteQuery = vi.fn(() => Promise.resolve({
  rows: [{ amount: 1000 }],
  columns: ['amount'],
  total: 1,
}));

const mockGenerateInterpretation = vi.fn(() => Promise.resolve('查询结果为1000元'));

vi.mock('../services/nl2sqlService', () => ({
  nl2sqlService: {
    analyzeIntent: mockAnalyzeIntent,
    generateSQL: mockGenerateSQL,
    executeQuery: mockExecuteQuery,
    generateInterpretation: mockGenerateInterpretation,
  },
}));

import { useNl2Sql } from '../useNl2Sql';

describe('useNl2Sql', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('initial state has empty values', () => {
    const { result } = renderHook(() => useNl2Sql());
    expect(result.current.loading).toBe(false);
    expect(result.current.steps).toEqual([]);
    expect(result.current.intent).toBeNull();
    expect(result.current.sql).toBeNull();
    expect(result.current.result).toBeNull();
    expect(result.current.interpretation).toBe('');
  });

  it('query does nothing when question is empty', async () => {
    const { result } = renderHook(() => useNl2Sql());
    await act(async () => {
      result.current.query('');
    });
    expect(mockAnalyzeIntent).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });

  it('query does nothing when question is whitespace', async () => {
    const { result } = renderHook(() => useNl2Sql());
    await act(async () => {
      result.current.query('   ');
    });
    expect(mockAnalyzeIntent).not.toHaveBeenCalled();
  });

  it('query starts loading', async () => {
    const { result } = renderHook(() => useNl2Sql());
    act(() => {
      result.current.query('今日销售额');
    });
    expect(result.current.loading).toBe(true);
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    }, { timeout: 10000 });
  });

  it('query completes and sets final state', async () => {
    const { result } = renderHook(() => useNl2Sql());
    act(() => {
      result.current.query('今日销售额');
    });
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    }, { timeout: 5000 });
    expect(result.current.intent).not.toBeNull();
    expect(result.current.sql).not.toBeNull();
    expect(result.current.result).not.toBeNull();
  });

  it('query handles errors gracefully', async () => {
    mockAnalyzeIntent.mockRejectedValueOnce(new Error('Network error'));
    const { result } = renderHook(() => useNl2Sql());
    act(() => {
      result.current.query('今日销售额');
    });
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    }, { timeout: 5000 });
  });

  it('reset clears all state', async () => {
    const { result } = renderHook(() => useNl2Sql());
    act(() => {
      result.current.query('今日销售额');
    });
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    }, { timeout: 5000 });
    act(() => {
      result.current.reset();
    });
    expect(result.current.loading).toBe(false);
    expect(result.current.steps).toEqual([]);
    expect(result.current.intent).toBeNull();
    expect(result.current.sql).toBeNull();
    expect(result.current.result).toBeNull();
    expect(result.current.interpretation).toBe('');
  });

  it('returns query function', () => {
    const { result } = renderHook(() => useNl2Sql());
    expect(typeof result.current.query).toBe('function');
  });

  it('returns reset function', () => {
    const { result } = renderHook(() => useNl2Sql());
    expect(typeof result.current.reset).toBe('function');
  });
});
