import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockAddPushRule = vi.fn();
const mockUpdatePushRule = vi.fn();
const mockDeletePushRule = vi.fn();

vi.mock('../notificationApi', () => ({
  notificationApi: {
    create: vi.fn(() => Promise.resolve()),
    listPushRules: vi.fn(() => Promise.resolve([
      { id: 1, ruleName: 'Rule1', ruleType: 'ask', field: 'amount', operator: 'gt', thresholdValue: '100', targetQuery: '', pushChannels: '', pushUsers: '', status: 'enabled', lastExecutedAt: null, createdAt: '2024-01-01' },
      { id: 2, ruleName: 'Rule2', ruleType: 'analysis', field: 'rate', operator: 'lt', thresholdValue: '5', targetQuery: '', pushChannels: '', pushUsers: '', status: 'disabled', lastExecutedAt: null, createdAt: '2024-01-01' },
    ])),
    createPushRule: vi.fn(() => Promise.resolve()),
    updatePushRule: vi.fn(() => Promise.resolve()),
    deletePushRule: vi.fn(() => Promise.resolve()),
    togglePushRule: vi.fn(() => Promise.resolve()),
    listPushChannels: vi.fn(() => Promise.resolve([
      { id: 1, channelCode: 'system', channelName: '站内信', enabled: 1, config: '', createdAt: '2024-01-01' },
      { id: 2, channelCode: 'email', channelName: '邮件', enabled: 1, config: '', createdAt: '2024-01-01' },
    ])),
  },
}));

vi.mock('@/stores/messageStore', () => ({
  useMessageStore: {
    getState: vi.fn(() => ({
      pushRules: [
        { id: 1, name: 'Rule1', type: 'ask', condition: { field: 'amount', operator: 'gt', value: '100' }, targetQuery: '', status: 'enabled', create_time: '2024-01-01', update_time: '2024-01-01' },
      ],
      addPushRule: mockAddPushRule,
      updatePushRule: mockUpdatePushRule,
      deletePushRule: mockDeletePushRule,
    })),
  },
}));

import { pushService } from '../pushService';
import { notificationApi } from '../notificationApi';

describe('pushService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (notificationApi.listPushRules as ReturnType<typeof vi.fn>).mockImplementation(() => Promise.resolve([
      { id: 1, ruleName: 'Rule1', ruleType: 'ask', field: 'amount', operator: 'gt', thresholdValue: '100', targetQuery: '', pushChannels: '', pushUsers: '', status: 'enabled', lastExecutedAt: null, createdAt: '2024-01-01' },
      { id: 2, ruleName: 'Rule2', ruleType: 'analysis', field: 'rate', operator: 'lt', thresholdValue: '5', targetQuery: '', pushChannels: '', pushUsers: '', status: 'disabled', lastExecutedAt: null, createdAt: '2024-01-01' },
    ]));
    (notificationApi.listPushChannels as ReturnType<typeof vi.fn>).mockImplementation(() => Promise.resolve([
      { id: 1, channelCode: 'system', channelName: '站内信', enabled: 1, config: '', createdAt: '2024-01-01' },
      { id: 2, channelCode: 'email', channelName: '邮件', enabled: 1, config: '', createdAt: '2024-01-01' },
    ]));
  });

  describe('sendPush', () => {
    it('returns success when API call succeeds', async () => {
      const result = await pushService.sendPush({
        channel: 'system', title: 'Test', content: 'Hello', receivers: ['user1'],
      });
      expect(result.success).toBe(true);
      expect(result.sentCount).toBe(1);
    });

    it('returns failure when API call fails', async () => {
      (notificationApi.create as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await pushService.sendPush({
        channel: 'system', title: 'Test', content: 'Hello', receivers: ['user1'],
      });
      expect(result.success).toBe(false);
      expect(result.failedCount).toBe(1);
    });
  });

  describe('checkRuleCondition', () => {
    it('returns true for gt when current > threshold', async () => {
      const result = await pushService.checkRuleCondition({ field: 'amount', operator: 'gt', value: '100' }, 150);
      expect(result).toBe(true);
    });

    it('returns false for gt when current <= threshold', async () => {
      const result = await pushService.checkRuleCondition({ field: 'amount', operator: 'gt', value: '100' }, 50);
      expect(result).toBe(false);
    });

    it('returns true for gte when current >= threshold', async () => {
      expect(await pushService.checkRuleCondition({ field: 'amount', operator: 'gte', value: '100' }, 100)).toBe(true);
      expect(await pushService.checkRuleCondition({ field: 'amount', operator: 'gte', value: '100' }, 99)).toBe(false);
    });

    it('returns true for lt when current < threshold', async () => {
      expect(await pushService.checkRuleCondition({ field: 'rate', operator: 'lt', value: '5' }, 3)).toBe(true);
      expect(await pushService.checkRuleCondition({ field: 'rate', operator: 'lt', value: '5' }, 7)).toBe(false);
    });

    it('returns true for lte when current <= threshold', async () => {
      expect(await pushService.checkRuleCondition({ field: 'rate', operator: 'lte', value: '5' }, 5)).toBe(true);
      expect(await pushService.checkRuleCondition({ field: 'rate', operator: 'lte', value: '5' }, 6)).toBe(false);
    });

    it('returns true for eq when current equals threshold', async () => {
      expect(await pushService.checkRuleCondition({ field: 'count', operator: 'eq', value: '10' }, 10)).toBe(true);
      expect(await pushService.checkRuleCondition({ field: 'count', operator: 'eq', value: '10' }, 11)).toBe(false);
    });

    it('returns false for unknown operator', async () => {
      const result = await pushService.checkRuleCondition({ field: 'amount', operator: 'neq', value: '100' }, 100);
      expect(result).toBe(false);
    });
  });

  describe('evaluateAllRules', () => {
    it('returns rules from API', async () => {
      const result = await pushService.evaluateAllRules();
      expect(result.rules).toHaveLength(1);
      expect(result.triggered).toBe(0);
    });

    it('returns empty when API fails', async () => {
      (notificationApi.listPushRules as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await pushService.evaluateAllRules();
      expect(result.rules).toEqual([]);
    });
  });

  describe('listPushRules', () => {
    it('falls back to message store when API fails', async () => {
      (notificationApi.listPushRules as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await pushService.listPushRules();
      expect(result).toHaveLength(1);
      expect(result[0].ruleName).toBe('Rule1');
    });
  });

  describe('createPushRule', () => {
    it('falls back to message store when API fails', async () => {
      (notificationApi.createPushRule as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      await pushService.createPushRule({
        ruleName: 'New Rule', ruleType: 'ask', field: 'amount', operator: 'gt', thresholdValue: '200',
      });
      expect(mockAddPushRule).toHaveBeenCalled();
    });
  });

  describe('updatePushRule', () => {
    it('falls back to message store when API fails', async () => {
      (notificationApi.updatePushRule as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      await pushService.updatePushRule(1, { ruleName: 'Updated' });
      expect(mockUpdatePushRule).toHaveBeenCalledWith(1, expect.objectContaining({ name: 'Updated' }));
    });
  });

  describe('deletePushRule', () => {
    it('falls back to message store when API fails', async () => {
      (notificationApi.deletePushRule as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      await pushService.deletePushRule(1);
      expect(mockDeletePushRule).toHaveBeenCalledWith(1);
    });
  });

  describe('togglePushRule', () => {
    it('falls back to message store when API fails', async () => {
      (notificationApi.togglePushRule as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      await pushService.togglePushRule(1, 'enabled');
      expect(mockUpdatePushRule).toHaveBeenCalledWith(1, expect.objectContaining({ status: 'enabled' }));
    });
  });

  describe('getAvailableChannels', () => {
    it('returns channels from API', async () => {
      const result = await pushService.getAvailableChannels();
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('system');
      expect(result[0].enabled).toBe(true);
    });

    it('falls back to default channels when API fails', async () => {
      (notificationApi.listPushChannels as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
      const result = await pushService.getAvailableChannels();
      expect(result.length).toBeGreaterThan(0);
      expect(result[0].id).toBe('system');
    });
  });

  describe('getDefaultTemplates', () => {
    it('returns 4 default templates', () => {
      const templates = pushService.getDefaultTemplates();
      expect(templates).toHaveLength(4);
      expect(templates[0].id).toBe('template_1');
      expect(templates[0].variables.length).toBeGreaterThan(0);
    });
  });

  describe('simulatePushExecution', () => {
    it('returns empty result', async () => {
      const result = await pushService.simulatePushExecution();
      expect(result.executed).toBe(0);
      expect(result.success).toBe(0);
      expect(result.failed).toBe(0);
    });
  });
});
