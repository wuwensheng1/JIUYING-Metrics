package com.metric.platform.core.monitor.service;

import java.util.List;
import java.util.Map;

public interface MonitorService {
    Map<String, Object> getSystemMetrics();
    List<Map<String, Object>> getServiceHealth();
    Map<String, Object> getDatabaseMetrics();
    Map<String, Object> getCacheMetrics();
    Map<String, Object> getApiMetrics();
    Map<String, Object> getJvmDetails();
    Map<String, Object> getThreadMetrics();
    Map<String, Object> getDiskMetrics();
    Map<String, Object> getHealthSummary();
    void recordApiCall(long responseTime, boolean isError, String endpoint);
    List<Map<String, Object>> getRecentApiLogs();
    Map<String, Object> getMonitorStats();
}
