package com.metric.platform.core.monitor.service.impl;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.atomic.AtomicLong;

class MonitorServiceImplTest {

    private MonitorServiceImpl monitorService;

    @BeforeEach
    void setUp() throws Exception {
        resetStaticFields();
        monitorService = new MonitorServiceImpl(null, null, null);
    }

    private void resetStaticFields() throws Exception {
        Field apiCallCountField = MonitorServiceImpl.class.getDeclaredField("apiCallCount");
        apiCallCountField.setAccessible(true);
        ((AtomicLong) apiCallCountField.get(null)).set(0);

        Field apiErrorCountField = MonitorServiceImpl.class.getDeclaredField("apiErrorCount");
        apiErrorCountField.setAccessible(true);
        ((AtomicLong) apiErrorCountField.get(null)).set(0);

        Field totalResponseTimeField = MonitorServiceImpl.class.getDeclaredField("totalResponseTime");
        totalResponseTimeField.setAccessible(true);
        ((AtomicLong) totalResponseTimeField.get(null)).set(0);

        Field apiLogsField = MonitorServiceImpl.class.getDeclaredField("apiLogs");
        apiLogsField.setAccessible(true);
        ((ConcurrentLinkedDeque<?>) apiLogsField.get(null)).clear();
    }

    @Test
    void getSystemMetrics_returnsExpectedKeys() {
        Map<String, Object> metrics = monitorService.getSystemMetrics();

        Assertions.assertTrue(metrics.containsKey("cpu"));
        Assertions.assertTrue(metrics.containsKey("memory"));
        Assertions.assertTrue(metrics.containsKey("jvm"));
        Assertions.assertTrue(metrics.containsKey("uptime"));
        Assertions.assertTrue(metrics.containsKey("timestamp"));

        Map<String, Object> cpu = (Map<String, Object>) metrics.get("cpu");
        Assertions.assertTrue(cpu.containsKey("usage"));
        Assertions.assertTrue(cpu.containsKey("processors"));

        Map<String, Object> memory = (Map<String, Object>) metrics.get("memory");
        Assertions.assertTrue(memory.containsKey("total"));
        Assertions.assertTrue(memory.containsKey("used"));
        Assertions.assertTrue(memory.containsKey("usage"));
    }

    @Test
    void getApiMetrics_initialState_returnsZeros() {
        Map<String, Object> metrics = monitorService.getApiMetrics();

        Assertions.assertEquals(0L, metrics.get("totalCalls"));
        Assertions.assertEquals(0L, metrics.get("totalErrors"));
        Assertions.assertTrue(metrics.containsKey("successRate"));
        Assertions.assertTrue(metrics.containsKey("errorRate"));
        Assertions.assertTrue(metrics.containsKey("avgResponseTime"));
    }

    @Test
    void recordApiCall_incrementsCounters() {
        monitorService.recordApiCall(100, false, "/metrics");
        monitorService.recordApiCall(200, true, "/metrics");

        Map<String, Object> metrics = monitorService.getApiMetrics();

        Assertions.assertEquals(2L, metrics.get("totalCalls"));
        Assertions.assertEquals(1L, metrics.get("totalErrors"));
    }

    @Test
    void getRecentApiLogs_returnsLogEntries() {
        monitorService.recordApiCall(100, false, "/metrics");
        monitorService.recordApiCall(200, true, "/datasource");

        List<Map<String, Object>> logs = monitorService.getRecentApiLogs();

        Assertions.assertEquals(2, logs.size());
        Assertions.assertEquals("/datasource", logs.get(0).get("endpoint"));
        Assertions.assertEquals("/metrics", logs.get(1).get("endpoint"));
    }

    @Test
    void getDiskMetrics_returnsPartitionInfo() {
        Map<String, Object> metrics = monitorService.getDiskMetrics();

        Assertions.assertTrue(metrics.containsKey("partitions"));
        Assertions.assertTrue(metrics.containsKey("timestamp"));
        List<Map<String, Object>> partitions = (List<Map<String, Object>>) metrics.get("partitions");
        Assertions.assertFalse(partitions.isEmpty());
        Assertions.assertTrue(partitions.get(0).containsKey("path"));
        Assertions.assertTrue(partitions.get(0).containsKey("totalSpace"));
    }

    @Test
    void getJvmDetails_returnsExpectedKeys() {
        Map<String, Object> details = monitorService.getJvmDetails();

        Assertions.assertTrue(details.containsKey("vmName"));
        Assertions.assertTrue(details.containsKey("heapMemory"));
        Assertions.assertTrue(details.containsKey("nonHeapMemory"));
        Assertions.assertTrue(details.containsKey("memoryPools"));
        Assertions.assertTrue(details.containsKey("garbageCollectors"));
    }

    @Test
    void getThreadMetrics_returnsExpectedKeys() {
        Map<String, Object> metrics = monitorService.getThreadMetrics();

        Assertions.assertTrue(metrics.containsKey("threadCount"));
        Assertions.assertTrue(metrics.containsKey("peakThreadCount"));
        Assertions.assertTrue(metrics.containsKey("daemonThreadCount"));
        Assertions.assertTrue(metrics.containsKey("threadStates"));
    }
}
