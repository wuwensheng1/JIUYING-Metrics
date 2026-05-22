import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { aiApi } from '../aiApi';

describe('aiApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('nl2Sql calls POST /query/ask', async () => {
    const request = { question: '今日销售额是多少' };
    await aiApi.nl2Sql(request);
    expect(apiPost).toHaveBeenCalledWith('/query/ask', request);
  });

  it('suggest calls POST /ai/suggest', async () => {
    await aiApi.suggest('销售额');
    expect(apiPost).toHaveBeenCalledWith('/ai/suggest', { question: '销售额' });
  });

  it('executeQuery calls POST /ai/execute', async () => {
    const request = { queryId: 1, parseId: 2 };
    await aiApi.executeQuery(request);
    expect(apiPost).toHaveBeenCalledWith('/ai/execute', request);
  });

  it('createChatSession calls POST /ai/chat-session', async () => {
    const request = { name: 'test', agentId: 1 };
    await aiApi.createChatSession(request);
    expect(apiPost).toHaveBeenCalledWith('/ai/chat-session', request);
  });

  it('rootCauseAnalysis calls POST /ai/root-cause', async () => {
    const request = { metricName: '销售额' };
    await aiApi.rootCauseAnalysis(request);
    expect(apiPost).toHaveBeenCalledWith('/ai/root-cause', request);
  });

  it('listAgents calls GET /ai/agent/list', async () => {
    await aiApi.listAgents();
    expect(apiGet).toHaveBeenCalledWith('/ai/agent/list');
  });

  it('submitDiagnosisFeedback calls POST /query/diagnosis/feedback', async () => {
    const request = { recordId: 1, helpful: true, comment: 'good' };
    await aiApi.submitDiagnosisFeedback(request);
    expect(apiPost).toHaveBeenCalledWith('/query/diagnosis/feedback', request);
  });
});
