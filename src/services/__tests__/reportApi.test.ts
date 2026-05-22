import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { reportApi } from '../reportApi';

describe('reportApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list calls GET /reports with page and size', async () => {
    await reportApi.list(2, 10);
    expect(apiGet).toHaveBeenCalledWith('/reports', { page: 2, size: 10 });
  });

  it('list uses defaults', async () => {
    await reportApi.list();
    expect(apiGet).toHaveBeenCalledWith('/reports', { page: 1, size: 20 });
  });

  it('getById calls GET /reports/:id', async () => {
    await reportApi.getById(3);
    expect(apiGet).toHaveBeenCalledWith('/reports/3');
  });

  it('create calls POST /reports', async () => {
    const data = { name: 'Report1' };
    await reportApi.create(data);
    expect(apiPost).toHaveBeenCalledWith('/reports', data);
  });

  it('update calls PUT /reports/:id', async () => {
    const data = { name: 'Updated' };
    await reportApi.update(3, data);
    expect(apiPut).toHaveBeenCalledWith('/reports/3', data);
  });

  it('delete calls DELETE /reports/:id', async () => {
    await reportApi.delete(3);
    expect(apiDelete).toHaveBeenCalledWith('/reports/3');
  });

  it('generate calls POST /reports/:id/generate', async () => {
    await reportApi.generate(3);
    expect(apiPost).toHaveBeenCalledWith('/reports/3/generate');
  });

  it('send calls POST /reports/:id/send', async () => {
    await reportApi.send(3);
    expect(apiPost).toHaveBeenCalledWith('/reports/3/send');
  });

  it('listTemplates calls GET /reports/templates', async () => {
    await reportApi.listTemplates();
    expect(apiGet).toHaveBeenCalledWith('/reports/templates');
  });
});
