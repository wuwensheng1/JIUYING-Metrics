import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
}));

import { apiGet } from '../api';
import { monitorApi } from '../monitorApi';

describe('monitorApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getSystemMetrics calls GET /system/monitor/metrics', async () => {
    await monitorApi.getSystemMetrics();
    expect(apiGet).toHaveBeenCalledWith('/system/monitor/metrics');
  });

  it('getServiceHealth calls GET /system/monitor/health', async () => {
    await monitorApi.getServiceHealth();
    expect(apiGet).toHaveBeenCalledWith('/system/monitor/health');
  });

  it('getRecentApiLogs calls GET /system/monitor/api/logs', async () => {
    await monitorApi.getRecentApiLogs();
    expect(apiGet).toHaveBeenCalledWith('/system/monitor/api/logs');
  });

  it('getHealthSummary calls GET /system/monitor/health-summary', async () => {
    await monitorApi.getHealthSummary();
    expect(apiGet).toHaveBeenCalledWith('/system/monitor/health-summary');
  });

  it('getDatabaseMetrics calls GET /system/monitor/database', async () => {
    await monitorApi.getDatabaseMetrics();
    expect(apiGet).toHaveBeenCalledWith('/system/monitor/database');
  });

  it('getCacheMetrics calls GET /system/monitor/cache', async () => {
    await monitorApi.getCacheMetrics();
    expect(apiGet).toHaveBeenCalledWith('/system/monitor/cache');
  });

  it('getApiMetrics calls GET /system/monitor/api', async () => {
    await monitorApi.getApiMetrics();
    expect(apiGet).toHaveBeenCalledWith('/system/monitor/api');
  });

  it('getJvmDetails calls GET /system/monitor/jvm', async () => {
    await monitorApi.getJvmDetails();
    expect(apiGet).toHaveBeenCalledWith('/system/monitor/jvm');
  });

  it('getThreadMetrics calls GET /system/monitor/threads', async () => {
    await monitorApi.getThreadMetrics();
    expect(apiGet).toHaveBeenCalledWith('/system/monitor/threads');
  });

  it('getDiskMetrics calls GET /system/monitor/disk', async () => {
    await monitorApi.getDiskMetrics();
    expect(apiGet).toHaveBeenCalledWith('/system/monitor/disk');
  });

  it('getMonitorStats calls GET /system/monitor/stats', async () => {
    await monitorApi.getMonitorStats();
    expect(apiGet).toHaveBeenCalledWith('/system/monitor/stats');
  });
});
