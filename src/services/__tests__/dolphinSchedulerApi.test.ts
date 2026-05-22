import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost } from '../api';
import { dolphinSchedulerApi } from '../dolphinSchedulerApi';

describe('dolphinSchedulerApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('isAvailable calls GET /schedule/dolphin/available', async () => {
    await dolphinSchedulerApi.isAvailable();
    expect(apiGet).toHaveBeenCalledWith('/schedule/dolphin/available');
  });

  it('listProjects calls GET /schedule/dolphin/projects', async () => {
    await dolphinSchedulerApi.listProjects();
    expect(apiGet).toHaveBeenCalledWith('/schedule/dolphin/projects');
  });

  it('createProject calls POST /schedule/dolphin/projects', async () => {
    const data = { name: 'Project1', description: 'Test' };
    await dolphinSchedulerApi.createProject(data);
    expect(apiPost).toHaveBeenCalledWith('/schedule/dolphin/projects', data);
  });

  it('listProcessDefinitions calls GET /schedule/dolphin/process-definitions', async () => {
    await dolphinSchedulerApi.listProcessDefinitions(123);
    expect(apiGet).toHaveBeenCalledWith('/schedule/dolphin/process-definitions', { projectCode: 123 });
  });

  it('createProcessDefinition calls POST /schedule/dolphin/process-definitions', async () => {
    const data = { projectCode: 123, name: 'Process1' };
    await dolphinSchedulerApi.createProcessDefinition(data);
    expect(apiPost).toHaveBeenCalledWith('/schedule/dolphin/process-definitions', data);
  });

  it('triggerProcess calls POST /schedule/dolphin/trigger/:code', async () => {
    await dolphinSchedulerApi.triggerProcess(456);
    expect(apiPost).toHaveBeenCalledWith('/schedule/dolphin/trigger/456');
  });

  it('getProcessInstance calls GET /schedule/dolphin/instances/:id', async () => {
    await dolphinSchedulerApi.getProcessInstance(789);
    expect(apiGet).toHaveBeenCalledWith('/schedule/dolphin/instances/789');
  });

  it('syncTask calls POST /schedule/dolphin/sync/:taskId', async () => {
    await dolphinSchedulerApi.syncTask(1);
    expect(apiPost).toHaveBeenCalledWith('/schedule/dolphin/sync/1');
  });
});
