import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost } from '../api';
import { userMappingApi } from '../userMappingApi';

describe('userMappingApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list calls GET /user-mapping/list', async () => {
    await userMappingApi.list();
    expect(apiGet).toHaveBeenCalledWith('/user-mapping/list');
  });

  it('syncUser calls POST /user-mapping/sync/:userId', async () => {
    await userMappingApi.syncUser(5);
    expect(apiPost).toHaveBeenCalledWith('/user-mapping/sync/5');
  });

  it('syncAll calls POST /user-mapping/sync-all', async () => {
    await userMappingApi.syncAll();
    expect(apiPost).toHaveBeenCalledWith('/user-mapping/sync-all');
  });
});
