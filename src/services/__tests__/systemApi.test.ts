import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
  default: {
    post: vi.fn(() => Promise.resolve({ data: {} })),
  },
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { approvalApi, dataSourceApi, userApi, roleApi, organizationApi } from '../systemApi';

describe('systemApi sub-APIs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('approvalApi', () => {
    it('listPending calls GET /approvals/pending', async () => {
      await approvalApi.listPending(1, 20);
      expect(apiGet).toHaveBeenCalledWith('/approvals/pending', { page: 1, size: 20 });
    });

    it('listMy calls GET /approvals/my', async () => {
      await approvalApi.listMy(2, 10);
      expect(apiGet).toHaveBeenCalledWith('/approvals/my', { page: 2, size: 10 });
    });

    it('getById calls GET /approvals/:id', async () => {
      await approvalApi.getById(5);
      expect(apiGet).toHaveBeenCalledWith('/approvals/5');
    });

    it('create calls POST /approvals', async () => {
      await approvalApi.create({ title: 'Test', type: 'metric', reason: 'test' });
      expect(apiPost).toHaveBeenCalledWith('/approvals', expect.objectContaining({ title: 'Test' }));
    });

    it('approve calls PUT /approvals/:id/approve', async () => {
      await approvalApi.approve(5, { approved: true });
      expect(apiPut).toHaveBeenCalledWith('/approvals/5/approve', { approved: true });
    });

    it('cancel calls PUT /approvals/:id/cancel', async () => {
      await approvalApi.cancel(5);
      expect(apiPut).toHaveBeenCalledWith('/approvals/5/cancel');
    });

    it('getToApprove calls GET /approvals/to-approve', async () => {
      await approvalApi.getToApprove(1, 20);
      expect(apiGet).toHaveBeenCalledWith('/approvals/to-approve', { page: 1, size: 20 });
    });

    it('getApprovalFlow calls GET /approvals/:id/flow', async () => {
      await approvalApi.getApprovalFlow(5);
      expect(apiGet).toHaveBeenCalledWith('/approvals/5/flow');
    });

    it('escalate calls PUT /approvals/:id/escalate', async () => {
      await approvalApi.escalate(5, { reason: 'urgent' });
      expect(apiPut).toHaveBeenCalledWith('/approvals/5/escalate', { reason: 'urgent' });
    });

    it('getStatistics calls GET /approvals/statistics', async () => {
      await approvalApi.getStatistics();
      expect(apiGet).toHaveBeenCalledWith('/approvals/statistics');
    });
  });

  describe('dataSourceApi', () => {
    it('list calls GET /datasources', async () => {
      await dataSourceApi.list(1, 20, 'test');
      expect(apiGet).toHaveBeenCalledWith('/datasources', { page: 1, size: 20, keyword: 'test' });
    });

    it('listAll calls GET /datasources/all', async () => {
      await dataSourceApi.listAll();
      expect(apiGet).toHaveBeenCalledWith('/datasources/all');
    });

    it('getById calls GET /datasources/:id', async () => {
      await dataSourceApi.getById(5);
      expect(apiGet).toHaveBeenCalledWith('/datasources/5');
    });

    it('create calls POST /datasources', async () => {
      await dataSourceApi.create({ sourceName: 'DS1', sourceType: 'mysql', host: 'localhost', port: 3306, databaseName: 'test', username: 'root' });
      expect(apiPost).toHaveBeenCalledWith('/datasources', expect.objectContaining({ sourceName: 'DS1' }));
    });

    it('update calls PUT /datasources/:id', async () => {
      await dataSourceApi.update(5, { sourceName: 'Updated' });
      expect(apiPut).toHaveBeenCalledWith('/datasources/5', expect.objectContaining({ sourceName: 'Updated' }));
    });

    it('delete calls DELETE /datasources/:id', async () => {
      await dataSourceApi.delete(5);
      expect(apiDelete).toHaveBeenCalledWith('/datasources/5');
    });

    it('testConnection calls POST /datasources/:id/test', async () => {
      await dataSourceApi.testConnection(5);
      expect(apiPost).toHaveBeenCalledWith('/datasources/5/test');
    });
  });

  describe('userApi', () => {
    it('list calls GET /system/users', async () => {
      await userApi.list(1, 20, 'admin');
      expect(apiGet).toHaveBeenCalledWith('/system/users', { page: 1, size: 20, keyword: 'admin' });
    });

    it('getById calls GET /system/users/:id', async () => {
      await userApi.getById(5);
      expect(apiGet).toHaveBeenCalledWith('/system/users/5');
    });

    it('create calls POST /system/users', async () => {
      await userApi.create({ username: 'newuser', name: 'New', password: 'pass123' });
      expect(apiPost).toHaveBeenCalledWith('/system/users', expect.objectContaining({ username: 'newuser' }));
    });

    it('update calls PUT /system/users/:id', async () => {
      await userApi.update(5, { name: 'Updated' });
      expect(apiPut).toHaveBeenCalledWith('/system/users/5', expect.objectContaining({ name: 'Updated' }));
    });

    it('delete calls DELETE /system/users/:id', async () => {
      await userApi.delete(5);
      expect(apiDelete).toHaveBeenCalledWith('/system/users/5');
    });

    it('resetPassword calls PUT /system/users/:id/reset-password', async () => {
      await userApi.resetPassword(5, 'newpass');
      expect(apiPut).toHaveBeenCalledWith('/system/users/5/reset-password', { newPassword: 'newpass' });
    });

    it('changePassword calls PUT /system/users/change-password', async () => {
      await userApi.changePassword({ oldPassword: 'old', newPassword: 'new' });
      expect(apiPut).toHaveBeenCalledWith('/system/users/change-password', { oldPassword: 'old', newPassword: 'new' });
    });

    it('updateProfile calls PUT /system/users/profile', async () => {
      await userApi.updateProfile({ name: 'Updated' });
      expect(apiPut).toHaveBeenCalledWith('/system/users/profile', { name: 'Updated' });
    });

    it('updateSettings calls PUT /system/users/settings', async () => {
      await userApi.updateSettings({ language: 'zh', theme: 'dark' });
      expect(apiPut).toHaveBeenCalledWith('/system/users/settings', { language: 'zh', theme: 'dark' });
    });
  });

  describe('roleApi', () => {
    it('list calls GET /system/roles', async () => {
      await roleApi.list(1, 20, 'admin');
      expect(apiGet).toHaveBeenCalledWith('/system/roles', { page: 1, size: 20, keyword: 'admin' });
    });

    it('listAll calls GET /system/roles/all', async () => {
      await roleApi.listAll();
      expect(apiGet).toHaveBeenCalledWith('/system/roles/all');
    });

    it('create calls POST /system/roles', async () => {
      await roleApi.create({ roleCode: 'test', roleName: 'Test' });
      expect(apiPost).toHaveBeenCalledWith('/system/roles', expect.objectContaining({ roleCode: 'test' }));
    });

    it('update calls PUT /system/roles/:id', async () => {
      await roleApi.update(5, { roleName: 'Updated' });
      expect(apiPut).toHaveBeenCalledWith('/system/roles/5', expect.objectContaining({ roleName: 'Updated' }));
    });

    it('delete calls DELETE /system/roles/:id', async () => {
      await roleApi.delete(5);
      expect(apiDelete).toHaveBeenCalledWith('/system/roles/5');
    });

    it('updatePermissions calls PUT /system/roles/:id/permissions', async () => {
      await roleApi.updatePermissions(5, [1, 2, 3]);
      expect(apiPut).toHaveBeenCalledWith('/system/roles/5/permissions', { permissionIds: [1, 2, 3] });
    });
  });

  describe('organizationApi', () => {
    it('list calls GET /organization', async () => {
      await organizationApi.list();
      expect(apiGet).toHaveBeenCalledWith('/organization');
    });

    it('getById calls GET /organization/:id', async () => {
      await organizationApi.getById(5);
      expect(apiGet).toHaveBeenCalledWith('/organization/5');
    });

    it('create calls POST /organization', async () => {
      await organizationApi.create({ orgCode: 'ORG1', orgName: 'Org1' });
      expect(apiPost).toHaveBeenCalledWith('/organization', expect.objectContaining({ orgCode: 'ORG1' }));
    });

    it('update calls PUT /organization/:id', async () => {
      await organizationApi.update(5, { orgName: 'Updated' });
      expect(apiPut).toHaveBeenCalledWith('/organization/5', expect.objectContaining({ orgName: 'Updated' }));
    });

    it('delete calls DELETE /organization/:id', async () => {
      await organizationApi.delete(5);
      expect(apiDelete).toHaveBeenCalledWith('/organization/5');
    });
  });
});
