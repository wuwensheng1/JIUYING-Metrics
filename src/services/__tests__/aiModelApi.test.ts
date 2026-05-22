import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { aiModelApi } from '../aiModelApi';

describe('aiModelApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list calls GET /ai/model/list with page and size', async () => {
    await aiModelApi.list(2, 10);
    expect(apiGet).toHaveBeenCalledWith('/ai/model/list', { page: 2, size: 10 });
  });

  it('list uses default page=1 and size=20', async () => {
    await aiModelApi.list();
    expect(apiGet).toHaveBeenCalledWith('/ai/model/list', { page: 1, size: 20 });
  });

  it('getById calls GET /ai/model/:id', async () => {
    await aiModelApi.getById(5);
    expect(apiGet).toHaveBeenCalledWith('/ai/model/5');
  });

  it('create calls POST /ai/model', async () => {
    const data = { modelName: 'test' };
    await aiModelApi.create(data);
    expect(apiPost).toHaveBeenCalledWith('/ai/model', data);
  });

  it('update calls PUT /ai/model/:id', async () => {
    const data = { modelName: 'updated' };
    await aiModelApi.update(3, data);
    expect(apiPut).toHaveBeenCalledWith('/ai/model/3', data);
  });

  it('delete calls DELETE /ai/model/:id', async () => {
    await aiModelApi.delete(7);
    expect(apiDelete).toHaveBeenCalledWith('/ai/model/7');
  });

  it('bindMetric calls POST /ai/model/:id/bind-metric', async () => {
    const data = { metricId: 1, bindingType: 'input' };
    await aiModelApi.bindMetric(3, data);
    expect(apiPost).toHaveBeenCalledWith('/ai/model/3/bind-metric', data);
  });

  it('unbindMetric calls DELETE /ai/model/:id/bind-metric/:metricId', async () => {
    await aiModelApi.unbindMetric(3, 1);
    expect(apiDelete).toHaveBeenCalledWith('/ai/model/3/bind-metric/1');
  });

  it('getMetricBindings calls GET /ai/model/:id/bindings', async () => {
    await aiModelApi.getMetricBindings(3);
    expect(apiGet).toHaveBeenCalledWith('/ai/model/3/bindings');
  });
});
