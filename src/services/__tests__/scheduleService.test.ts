import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

vi.mock('../scheduleApi', () => ({
  scheduleApi: {
    start: vi.fn(() => Promise.resolve()),
    stop: vi.fn(() => Promise.resolve()),
    listLogs: vi.fn(() => Promise.resolve({ records: [], total: 0, page: 1, size: 20 })),
  },
}));

import { scheduleService } from '../scheduleService';

describe('scheduleService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('executeTask', () => {
    it('calls scheduleApi.start with taskId', async () => {
      const { scheduleApi } = await import('../scheduleApi');
      await scheduleService.executeTask(5);
      expect(scheduleApi.start).toHaveBeenCalledWith(5);
    });
  });

  describe('stopTask', () => {
    it('calls scheduleApi.stop with taskId', async () => {
      const { scheduleApi } = await import('../scheduleApi');
      await scheduleService.stopTask(5);
      expect(scheduleApi.stop).toHaveBeenCalledWith(5);
    });
  });

  describe('getTaskLogs', () => {
    it('calls scheduleApi.listLogs with taskId', async () => {
      const { scheduleApi } = await import('../scheduleApi');
      await scheduleService.getTaskLogs(5, 1, 20);
      expect(scheduleApi.listLogs).toHaveBeenCalledWith(5, 1, 20);
    });
  });

  describe('parseCronExpression', () => {
    it('returns error for invalid cron with wrong number of fields', () => {
      const result = scheduleService.parseCronExpression('0 0 * *');
      expect(result.nextRuns).toEqual([]);
      expect(result.description).toContain('无效的cron表达式');
    });

    it('parses every hour cron', () => {
      const result = scheduleService.parseCronExpression('0 * * * *');
      expect(result.description).toBe('每小时整点执行');
      expect(result.nextRuns.length).toBeGreaterThan(0);
    });

    it('parses every N minutes cron', () => {
      const result = scheduleService.parseCronExpression('*/15 * * * *');
      expect(result.description).toBe('每15分钟执行');
    });

    it('parses every N hours cron', () => {
      const result = scheduleService.parseCronExpression('0 */2 * * *');
      expect(result.description).toBe('每2小时执行');
    });

    it('parses daily cron', () => {
      const result = scheduleService.parseCronExpression('30 8 * * *');
      expect(result.description).toBe('每天 08:30 执行');
    });

    it('parses weekly cron (Sunday)', () => {
      const result = scheduleService.parseCronExpression('0 9 * * 0');
      expect(result.description).toBe('每周日 09:00 执行');
    });

    it('parses weekly cron (Monday)', () => {
      const result = scheduleService.parseCronExpression('0 9 * * 1');
      expect(result.description).toBe('每周一 09:00 执行');
    });

    it('parses monthly cron', () => {
      const result = scheduleService.parseCronExpression('0 10 1 * *');
      expect(result.description).toBe('每月1日 10:00 执行');
    });

    it('parses specific day of month cron', () => {
      const result = scheduleService.parseCronExpression('0 10 15 * *');
      expect(result.description).toBe('每月15日 10:00 执行');
    });

    it('parses yearly cron', () => {
      const result = scheduleService.parseCronExpression('0 0 1 1 *');
      expect(result.description).toBe('每年1月1日 00:00 执行');
    });

    it('parses specific day of week cron', () => {
      const result = scheduleService.parseCronExpression('0 9 * * 3');
      expect(result.description).toBe('每周三 09:00 执行');
    });

    it('handles custom cron expression', () => {
      const result = scheduleService.parseCronExpression('30 8 1,15 * *');
      expect(result.description).toContain('每月');
      expect(result.description).toContain('08:30');
    });

    it('generates up to 5 next run times', () => {
      const result = scheduleService.parseCronExpression('0 * * * *');
      expect(result.nextRuns.length).toBeLessThanOrEqual(5);
    });
  });
});
