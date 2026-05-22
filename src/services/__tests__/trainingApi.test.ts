import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { trainingApi } from '../trainingApi';

describe('trainingApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('listTasks calls GET /training/tasks with page and size', async () => {
    await trainingApi.listTasks(2, 10);
    expect(apiGet).toHaveBeenCalledWith('/training/tasks', { page: 2, size: 10 });
  });

  it('getById calls GET /training/tasks/:id', async () => {
    await trainingApi.getById(3);
    expect(apiGet).toHaveBeenCalledWith('/training/tasks/3');
  });

  it('create calls POST /training/tasks', async () => {
    const data = { taskName: 'Task1' };
    await trainingApi.create(data);
    expect(apiPost).toHaveBeenCalledWith('/training/tasks', data);
  });

  it('start calls POST /training/tasks/:id/start', async () => {
    await trainingApi.start(3);
    expect(apiPost).toHaveBeenCalledWith('/training/tasks/3/start');
  });

  it('pause calls PUT /training/tasks/:id/pause', async () => {
    await trainingApi.pause(3);
    expect(apiPut).toHaveBeenCalledWith('/training/tasks/3/pause');
  });

  it('resume calls PUT /training/tasks/:id/resume', async () => {
    await trainingApi.resume(3);
    expect(apiPut).toHaveBeenCalledWith('/training/tasks/3/resume');
  });

  it('delete calls DELETE /training/tasks/:id', async () => {
    await trainingApi.delete(3);
    expect(apiDelete).toHaveBeenCalledWith('/training/tasks/3');
  });
});
