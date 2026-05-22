import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPut } from '../api';
import { configApi } from '../configApi';

describe('configApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list calls GET /system/config without category', async () => {
    await configApi.list();
    expect(apiGet).toHaveBeenCalledWith('/system/config', undefined);
  });

  it('list calls GET /system/config with category', async () => {
    await configApi.list('general');
    expect(apiGet).toHaveBeenCalledWith('/system/config', { category: 'general' });
  });

  it('listAllGrouped calls GET /system/config/grouped', async () => {
    await configApi.listAllGrouped();
    expect(apiGet).toHaveBeenCalledWith('/system/config/grouped');
  });

  it('getByKey calls GET /system/config/:key', async () => {
    await configApi.getByKey('app.name');
    expect(apiGet).toHaveBeenCalledWith('/system/config/app.name');
  });

  it('update calls PUT /system/config/:key', async () => {
    await configApi.update('app.name', 'NewApp');
    expect(apiPut).toHaveBeenCalledWith('/system/config/app.name', { configValue: 'NewApp' });
  });

  it('batchUpdate calls PUT /system/config/batch', async () => {
    const items = [
      { configKey: 'app.name', configValue: 'App1' },
      { configKey: 'app.version', configValue: '2.0' },
    ];
    await configApi.batchUpdate(items);
    expect(apiPut).toHaveBeenCalledWith('/system/config/batch', { items });
  });
});
