import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { standardApi } from '../standardApi';

describe('standardApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list calls GET /standards without type', async () => {
    await standardApi.list();
    expect(apiGet).toHaveBeenCalledWith('/standards', undefined);
  });

  it('list calls GET /standards with type', async () => {
    await standardApi.list('naming');
    expect(apiGet).toHaveBeenCalledWith('/standards', { type: 'naming' });
  });

  it('create calls POST /standards', async () => {
    const data = { name: 'Standard1', standardType: 'naming' };
    await standardApi.create(data);
    expect(apiPost).toHaveBeenCalledWith('/standards', data);
  });

  it('update calls PUT /standards/:id', async () => {
    const data = { name: 'Updated' };
    await standardApi.update(1, data);
    expect(apiPut).toHaveBeenCalledWith('/standards/1', data);
  });

  it('delete calls DELETE /standards/:id', async () => {
    await standardApi.delete(1);
    expect(apiDelete).toHaveBeenCalledWith('/standards/1');
  });
});
