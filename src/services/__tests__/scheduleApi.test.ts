import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { scheduleApi } from '../scheduleApi';

describe('scheduleApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('listTasks calls GET /schedule/tasks with page and size', async () => {
    await scheduleApi.listTasks(2, 10);
    expect(apiGet).toHaveBeenCalledWith('/schedule/tasks', { page: 2, size: 10 });
  });

  it('getById calls GET /schedule/tasks/:id', async () => {
    await scheduleApi.getById(3);
    expect(apiGet).toHaveBeenCalledWith('/schedule/tasks/3');
  });

  it('create calls POST /schedule/tasks', async () => {
    const data = { taskName: 'Task1', taskType: 'metric', cronExpression: '0 0 * * *' };
    await scheduleApi.create(data);
    expect(apiPost).toHaveBeenCalledWith('/schedule/tasks', data);
  });

  it('update calls PUT /schedule/tasks/:id', async () => {
    const data = { taskName: 'Updated' };
    await scheduleApi.update(3, data);
    expect(apiPut).toHaveBeenCalledWith('/schedule/tasks/3', data);
  });

  it('delete calls DELETE /schedule/tasks/:id', async () => {
    await scheduleApi.delete(3);
    expect(apiDelete).toHaveBeenCalledWith('/schedule/tasks/3');
  });

  it('start calls PUT /schedule/tasks/:id/start', async () => {
    await scheduleApi.start(3);
    expect(apiPut).toHaveBeenCalledWith('/schedule/tasks/3/start');
  });

  it('stop calls PUT /schedule/tasks/:id/stop', async () => {
    await scheduleApi.stop(3);
    expect(apiPut).toHaveBeenCalledWith('/schedule/tasks/3/stop');
  });

  it('listLogs calls GET /schedule/tasks/:id/logs', async () => {
    await scheduleApi.listLogs(3, 2, 10);
    expect(apiGet).toHaveBeenCalledWith('/schedule/tasks/3/logs', { page: 2, size: 10 });
  });

  it('validateCron calls POST /schedule/cron/validate', async () => {
    await scheduleApi.validateCron('0 0 * * *');
    expect(apiPost).toHaveBeenCalledWith('/schedule/cron/validate', { cronExpression: '0 0 * * *' });
  });

  it('getDependencies calls GET /schedule/tasks/:id/dependencies', async () => {
    await scheduleApi.getDependencies(3);
    expect(apiGet).toHaveBeenCalledWith('/schedule/tasks/3/dependencies');
  });

  it('executeWithDeps calls POST /schedule/tasks/:id/execute-with-deps', async () => {
    await scheduleApi.executeWithDeps(3);
    expect(apiPost).toHaveBeenCalledWith('/schedule/tasks/3/execute-with-deps');
  });

  it('getStatistics calls GET /schedule/statistics', async () => {
    await scheduleApi.getStatistics();
    expect(apiGet).toHaveBeenCalledWith('/schedule/statistics');
  });
});
