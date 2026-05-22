import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost } from '../api';
import { metricParserApi } from '../metricParserApi';

describe('metricParserApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('parseAndQuery calls POST /metric-parser/parse', async () => {
    const data = { question: '今日销售额' };
    await metricParserApi.parseAndQuery(data);
    expect(apiPost).toHaveBeenCalledWith('/metric-parser/parse', data);
  });

  it('canParse calls GET /metric-parser/can-parse', async () => {
    await metricParserApi.canParse('今日销售额');
    expect(apiGet).toHaveBeenCalledWith('/metric-parser/can-parse', { question: '今日销售额' });
  });

  it('getPatterns calls GET /metric-parser/patterns', async () => {
    await metricParserApi.getPatterns();
    expect(apiGet).toHaveBeenCalledWith('/metric-parser/patterns');
  });
});
