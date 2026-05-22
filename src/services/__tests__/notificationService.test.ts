import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockAddMessage = vi.fn();
const mockMarkAsRead = vi.fn();
const mockMarkAllAsRead = vi.fn();
const mockDeleteMessage = vi.fn();

vi.mock('../notificationApi', () => ({
  notificationApi: {
    create: vi.fn(() => Promise.resolve()),
    list: vi.fn(() => Promise.resolve({ records: [], total: 0, page: 1, size: 20 })),
    markAsRead: vi.fn(() => Promise.resolve()),
    markAllAsRead: vi.fn(() => Promise.resolve()),
    delete: vi.fn(() => Promise.resolve()),
    getUnreadCount: vi.fn(() => Promise.resolve(3)),
    listPushRules: vi.fn(() => Promise.resolve([])),
    createPushRule: vi.fn(() => Promise.resolve()),
    updatePushRule: vi.fn(() => Promise.resolve()),
    deletePushRule: vi.fn(() => Promise.resolve()),
    togglePushRule: vi.fn(() => Promise.resolve()),
    listPushChannels: vi.fn(() => Promise.resolve([])),
  },
}));

vi.mock('@/stores/messageStore', () => ({
  useMessageStore: {
    getState: vi.fn(() => ({
      messages: [
        { id: 1, type: 'push', title: 'Test', content: 'Hello', source: 'system', isRead: false, create_time: '2024-01-01' },
        { id: 2, type: 'alert', title: 'Alert', content: 'Warning', source: 'analysis', isRead: true, create_time: '2024-01-02' },
      ],
      addMessage: mockAddMessage,
      markAsRead: mockMarkAsRead,
      markAllAsRead: mockMarkAllAsRead,
      deleteMessage: mockDeleteMessage,
      pushRules: [],
      addPushRule: vi.fn(),
      updatePushRule: vi.fn(),
      deletePushRule: vi.fn(),
    })),
  },
}));

import { notificationService } from '../notificationService';
import { notificationApi } from '../notificationApi';

describe('notificationService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('sendNotification', () => {
    it('returns success when API call succeeds', async () => {
      const result = await notificationService.sendNotification({
        type: 'approval_submitted',
        title: 'Test',
        content: 'Hello',
        recipients: [{ userId: '1', userName: 'User1', department: 'Dept1' }],
      });
      expect(result.success).toBe(true);
      expect(notificationApi.create).toHaveBeenCalled();
    });

    it('falls back to local notification when API fails', async () => {
      (notificationApi.create as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await notificationService.sendNotification({
        type: 'approval_submitted',
        title: 'Test',
        content: 'Hello',
        recipients: [{ userId: '1', userName: 'User1', department: 'Dept1' }],
      });
      expect(result.success).toBe(true);
      expect(result.message).toContain('本地降级');
      expect(mockAddMessage).toHaveBeenCalled();
    });

    it('sends alert type for rejected notifications', async () => {
      (notificationApi.create as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      await notificationService.sendNotification({
        type: 'approval_rejected',
        title: 'Rejected',
        content: 'Rejected',
        recipients: [{ userId: '1', userName: 'User1', department: 'Dept1' }],
      });
      expect(mockAddMessage).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'alert' })
      );
    });

    it('sends system type for system notifications', async () => {
      (notificationApi.create as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      await notificationService.sendNotification({
        type: 'system',
        title: 'System',
        content: 'System msg',
        recipients: [{ userId: '1', userName: 'User1', department: 'Dept1' }],
      });
      expect(mockAddMessage).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'system' })
      );
    });

    it('maps high priority to urgent level', async () => {
      await notificationService.sendNotification({
        type: 'approval_submitted',
        title: 'Test',
        content: 'Hello',
        recipients: [{ userId: '1', userName: 'User1', department: 'Dept1' }],
        priority: 'high',
      });
      expect(notificationApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ level: 'urgent' })
      );
    });

    it('maps low priority to info level', async () => {
      await notificationService.sendNotification({
        type: 'approval_submitted',
        title: 'Test',
        content: 'Hello',
        recipients: [{ userId: '1', userName: 'User1', department: 'Dept1' }],
        priority: 'low',
      });
      expect(notificationApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ level: 'info' })
      );
    });
  });

  describe('getNotifications', () => {
    it('returns notifications from API', async () => {
      const result = await notificationService.getNotifications({ page: 1, size: 20 });
      expect(result.records).toEqual([]);
    });

    it('falls back to message store when API fails', async () => {
      (notificationApi.list as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await notificationService.getNotifications({ page: 1, size: 20 });
      expect(result.records).toHaveLength(2);
      expect(result.total).toBe(2);
    });
  });

  describe('markAsRead', () => {
    it('calls API markAsRead', async () => {
      await notificationService.markAsRead(1);
      expect(notificationApi.markAsRead).toHaveBeenCalledWith(1);
    });

    it('falls back to message store when API fails', async () => {
      (notificationApi.markAsRead as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      await notificationService.markAsRead(1);
      expect(mockMarkAsRead).toHaveBeenCalledWith(1);
    });
  });

  describe('markAllAsRead', () => {
    it('calls API markAllAsRead', async () => {
      await notificationService.markAllAsRead();
      expect(notificationApi.markAllAsRead).toHaveBeenCalled();
    });

    it('falls back to message store when API fails', async () => {
      (notificationApi.markAllAsRead as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      await notificationService.markAllAsRead();
      expect(mockMarkAllAsRead).toHaveBeenCalled();
    });
  });

  describe('deleteNotification', () => {
    it('falls back to message store when API fails', async () => {
      (notificationApi.delete as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      await notificationService.deleteNotification(1);
      expect(mockDeleteMessage).toHaveBeenCalledWith(1);
    });
  });

  describe('getUnreadCount', () => {
    it('returns count from API', async () => {
      const result = await notificationService.getUnreadCount();
      expect(result).toBe(3);
    });

    it('falls back to message store when API fails', async () => {
      (notificationApi.getUnreadCount as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await notificationService.getUnreadCount();
      expect(result).toBe(1);
    });
  });

  describe('notifyApprovalSubmitted', () => {
    it('sends notification with correct type', async () => {
      const result = await notificationService.notifyApprovalSubmitted({
        approvalId: '1', metricCode: 'M001', metricName: 'Test', action: 'update',
        applicantName: 'User1', affectedDepartments: [{ userId: '2', userName: 'User2', department: 'Dept1' }],
      });
      expect(result.success).toBe(true);
    });
  });

  describe('notifyApprovalApproved', () => {
    it('sends all-approved notification', async () => {
      const result = await notificationService.notifyApprovalApproved({
        approvalId: '1', metricCode: 'M001', metricName: 'Test',
        applicantName: 'User1', approverName: 'User2', allApproversApproved: true,
      });
      expect(result.success).toBe(true);
    });

    it('sends partial approval notification', async () => {
      const result = await notificationService.notifyApprovalApproved({
        approvalId: '1', metricCode: 'M001', metricName: 'Test',
        applicantName: 'User1', approverName: 'User2', allApproversApproved: false,
      });
      expect(result.success).toBe(true);
    });
  });
});
