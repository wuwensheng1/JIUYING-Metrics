import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiDelete } from '../api';
import { pipelineApi } from '../pipelineApi';

describe('pipelineApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list calls GET /pipeline with page and size', async () => {
    await pipelineApi.list(2, 10);
    expect(apiGet).toHaveBeenCalledWith('/pipeline', { page: 2, size: 10 });
  });

  it('getById calls GET /pipeline/:id', async () => {
    await pipelineApi.getById(3);
    expect(apiGet).toHaveBeenCalledWith('/pipeline/3');
  });

  it('create calls POST /pipeline', async () => {
    const data = { name: 'Pipe1', sourceQuery: 'SELECT 1', targetTable: 't1', dataSourceId: 1, cronExpression: '0 0 * * *' };
    await pipelineApi.create(data);
    expect(apiPost).toHaveBeenCalledWith('/pipeline', data);
  });

  it('delete calls DELETE /pipeline/:id', async () => {
    await pipelineApi.delete(3);
    expect(apiDelete).toHaveBeenCalledWith('/pipeline/3');
  });

  it('start calls POST /pipeline/:id/start', async () => {
    await pipelineApi.start(3);
    expect(apiPost).toHaveBeenCalledWith('/pipeline/3/start');
  });

  it('stop calls POST /pipeline/:id/stop', async () => {
    await pipelineApi.stop(3);
    expect(apiPost).toHaveBeenCalledWith('/pipeline/3/stop');
  });

  it('execute calls POST /pipeline/:id/execute', async () => {
    await pipelineApi.execute(3);
    expect(apiPost).toHaveBeenCalledWith('/pipeline/3/execute');
  });

  it('executeFull calls POST /pipeline/:id/execute-full', async () => {
    await pipelineApi.executeFull(3, true);
    expect(apiPost).toHaveBeenCalledWith('/pipeline/3/execute-full?syncToDS=true');
  });

  it('listLogs calls GET /pipeline/:id/logs', async () => {
    await pipelineApi.listLogs(3);
    expect(apiGet).toHaveBeenCalledWith('/pipeline/3/logs');
  });

  it('calculateMetrics calls GET /pipeline/metrics', async () => {
    await pipelineApi.calculateMetrics(1, 'M001', '2024-01-01', '2024-01-31');
    expect(apiGet).toHaveBeenCalledWith('/pipeline/metrics', {
      dataSourceId: 1, metricCode: 'M001', startDate: '2024-01-01', endDate: '2024-01-31',
    });
  });
});
