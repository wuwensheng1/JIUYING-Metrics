import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { permissionApi } from '../permissionApi';

describe('permissionApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list calls GET /data-permissions without type', async () => {
    await permissionApi.list();
    expect(apiGet).toHaveBeenCalledWith('/data-permissions', undefined);
  });

  it('list calls GET /data-permissions with type', async () => {
    await permissionApi.list('row');
    expect(apiGet).toHaveBeenCalledWith('/data-permissions', { type: 'row' });
  });

  it('create calls POST /data-permissions', async () => {
    const data = { policyType: 'row', name: 'test' };
    await permissionApi.create(data);
    expect(apiPost).toHaveBeenCalledWith('/data-permissions', data);
  });

  it('update calls PUT /data-permissions/:id', async () => {
    const data = { name: 'updated' };
    await permissionApi.update(1, data);
    expect(apiPut).toHaveBeenCalledWith('/data-permissions/1', data);
  });

  it('delete calls DELETE /data-permissions/:id', async () => {
    await permissionApi.delete(1);
    expect(apiDelete).toHaveBeenCalledWith('/data-permissions/1');
  });

  it('listPermissions calls GET /system/permissions', async () => {
    await permissionApi.listPermissions();
    expect(apiGet).toHaveBeenCalledWith('/system/permissions');
  });

  it('createPermission calls POST /system/permissions', async () => {
    const data = { code: 'test:perm', name: 'Test' };
    await permissionApi.createPermission(data);
    expect(apiPost).toHaveBeenCalledWith('/system/permissions', data);
  });

  it('deletePermission calls DELETE /system/permissions/:id', async () => {
    await permissionApi.deletePermission(5);
    expect(apiDelete).toHaveBeenCalledWith('/system/permissions/5');
  });
});
