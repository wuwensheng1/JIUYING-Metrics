import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';
import { notificationApi } from '../notificationApi';

describe('notificationApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list calls GET /notifications with params', async () => {
    const params = { page: 1, size: 10, type: 'push', isRead: 0 };
    await notificationApi.list(params);
    expect(apiGet).toHaveBeenCalledWith('/notifications', params);
  });

  it('getById calls GET /notifications/:id', async () => {
    await notificationApi.getById(3);
    expect(apiGet).toHaveBeenCalledWith('/notifications/3');
  });

  it('create calls POST /notifications', async () => {
    const data = { title: 'Test', content: 'Hello', type: 'push', level: 'normal', sender: 'system' };
    await notificationApi.create(data);
    expect(apiPost).toHaveBeenCalledWith('/notifications', data);
  });

  it('markAsRead calls PUT /notifications/:id/read', async () => {
    await notificationApi.markAsRead(3);
    expect(apiPut).toHaveBeenCalledWith('/notifications/3/read');
  });

  it('markAllAsRead calls PUT /notifications/read-all', async () => {
    await notificationApi.markAllAsRead();
    expect(apiPut).toHaveBeenCalledWith('/notifications/read-all');
  });

  it('delete calls DELETE /notifications/:id', async () => {
    await notificationApi.delete(3);
    expect(apiDelete).toHaveBeenCalledWith('/notifications/3');
  });

  it('getUnreadCount calls GET /notifications/unread-count', async () => {
    await notificationApi.getUnreadCount();
    expect(apiGet).toHaveBeenCalledWith('/notifications/unread-count');
  });

  it('listPushRules calls GET /notifications/push-rules', async () => {
    await notificationApi.listPushRules();
    expect(apiGet).toHaveBeenCalledWith('/notifications/push-rules');
  });

  it('createPushRule calls POST /notifications/push-rules', async () => {
    const data = { ruleName: 'Rule1', ruleType: 'ask', field: 'amount', operator: 'gt', thresholdValue: '100' };
    await notificationApi.createPushRule(data);
    expect(apiPost).toHaveBeenCalledWith('/notifications/push-rules', data);
  });

  it('updatePushRule calls PUT /notifications/push-rules/:id', async () => {
    const data = { ruleName: 'Updated' };
    await notificationApi.updatePushRule(1, data);
    expect(apiPut).toHaveBeenCalledWith('/notifications/push-rules/1', data);
  });

  it('deletePushRule calls DELETE /notifications/push-rules/:id', async () => {
    await notificationApi.deletePushRule(1);
    expect(apiDelete).toHaveBeenCalledWith('/notifications/push-rules/1');
  });

  it('togglePushRule calls PUT /notifications/push-rules/:id/toggle', async () => {
    await notificationApi.togglePushRule(1, 'enabled');
    expect(apiPut).toHaveBeenCalledWith('/notifications/push-rules/1/toggle?status=enabled');
  });

  it('listPushChannels calls GET /notifications/push-channels', async () => {
    await notificationApi.listPushChannels();
    expect(apiGet).toHaveBeenCalledWith('/notifications/push-channels');
  });

  it('updatePushChannel calls PUT /notifications/push-channels/:id', async () => {
    const data = { enabled: 1 };
    await notificationApi.updatePushChannel(1, data);
    expect(apiPut).toHaveBeenCalledWith('/notifications/push-channels/1', data);
  });
});
