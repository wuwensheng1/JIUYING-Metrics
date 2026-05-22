import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { modelApi } from '../modelApi';

describe('modelApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list calls GET /models with status, page, size', async () => {
    await modelApi.list('active', 2, 10);
    expect(apiGet).toHaveBeenCalledWith('/models', { status: 'active', page: 2, size: 10 });
  });

  it('list uses defaults when no params', async () => {
    await modelApi.list();
    expect(apiGet).toHaveBeenCalledWith('/models', { status: undefined, page: 1, size: 20 });
  });

  it('getById calls GET /models/:id', async () => {
    await modelApi.getById(3);
    expect(apiGet).toHaveBeenCalledWith('/models/3');
  });

  it('create calls POST /models', async () => {
    const data = { name: 'Model1' };
    await modelApi.create(data);
    expect(apiPost).toHaveBeenCalledWith('/models', data);
  });

  it('update calls PUT /models/:id', async () => {
    const data = { name: 'Updated' };
    await modelApi.update(3, data);
    expect(apiPut).toHaveBeenCalledWith('/models/3', data);
  });

  it('delete calls DELETE /models/:id', async () => {
    await modelApi.delete(3);
    expect(apiDelete).toHaveBeenCalledWith('/models/3');
  });
});
