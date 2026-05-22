package com.metric.platform.core.monitor.service.impl;

import com.metric.platform.core.monitor.service.MonitorService;
import com.zaxxer.hikari.HikariDataSource;
import com.zaxxer.hikari.HikariPoolMXBean;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.actuate.health.HealthEndpoint;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.io.File;
import java.lang.management.*;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.util.*;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.atomic.AtomicLong;

@Slf4j
@Service
@RequiredArgsConstructor
public class MonitorServiceImpl implements MonitorService {

    private final HealthEndpoint healthEndpoint;
    private final DataSource dataSource;
    private final RedisTemplate<String, Object> redisTemplate;
    
    private static final AtomicLong apiCallCount = new AtomicLong(0);
    private static final AtomicLong apiErrorCount = new AtomicLong(0);
    private static final AtomicLong totalResponseTime = new AtomicLong(0);
    private static final ConcurrentLinkedDeque<Map<String, Object>> apiLogs = new ConcurrentLinkedDeque<>();
    private static final int MAX_LOG_ENTRIES = 100;

    @Override
    public Map<String, Object> getSystemMetrics() {
        Map<String, Object> metrics = new HashMap<>();
        
        OperatingSystemMXBean osBean = ManagementFactory.getOperatingSystemMXBean();
        MemoryMXBean memoryBean = ManagementFactory.getMemoryMXBean();
        
        long totalMemory = memoryBean.getHeapMemoryUsage().getMax();
        long usedMemory = memoryBean.getHeapMemoryUsage().getUsed();
        long freeMemory = memoryBean.getHeapMemoryUsage().getCommitted() - usedMemory;
        double memoryUsage = totalMemory > 0 ? (double) usedMemory / totalMemory * 100 : 0;
        
        int processors = osBean.getAvailableProcessors();
        double cpuLoad = osBean.getSystemLoadAverage();
        double cpuUsage = cpuLoad >= 0 ? (cpuLoad / processors) * 100 : 0;
        
        Runtime runtime = Runtime.getRuntime();
        long jvmTotalMemory = runtime.totalMemory();
        long jvmFreeMemory = runtime.freeMemory();
        long jvmUsedMemory = jvmTotalMemory - jvmFreeMemory;
        double jvmMemoryUsage = jvmTotalMemory > 0 ? (double) jvmUsedMemory / jvmTotalMemory * 100 : 0;
        
        long uptime = ManagementFactory.getRuntimeMXBean().getUptime();
        
        metrics.put("cpu", Map.of(
                "usage", Math.round(cpuUsage * 100.0) / 100.0,
                "loadAverage", cpuLoad >= 0 ? cpuLoad : 0,
                "processors", processors
        ));
        
        metrics.put("memory", Map.of(
                "total", totalMemory,
                "used", usedMemory,
                "free", freeMemory,
                "usage", Math.round(memoryUsage * 100.0) / 100.0
        ));
        
        metrics.put("jvm", Map.of(
                "totalMemory", jvmTotalMemory,
                "usedMemory", jvmUsedMemory,
                "freeMemory", jvmFreeMemory,
                "maxMemory", runtime.maxMemory(),
                "usage", Math.round(jvmMemoryUsage * 100.0) / 100.0
        ));
        
        metrics.put("uptime", uptime);
        metrics.put("timestamp", System.currentTimeMillis());
        
        return metrics;
    }

    @Override
    public List<Map<String, Object>> getServiceHealth() {
        List<Map<String, Object>> services = new ArrayList<>();

        Map<String, Object> apiGateway = new HashMap<>();
        apiGateway.put("id", 1);
        apiGateway.put("name", "API 网关");
        apiGateway.put("status", healthEndpoint.health().getStatus().getCode());
        apiGateway.put("responseTime", 15);
        apiGateway.put("errorRate", 0.1);
        apiGateway.put("uptime", "99.99%");
        apiGateway.put("lastCheck", new Date());
        services.add(apiGateway);

        services.add(inferServiceHealthFromApiLogs(2, "指标计算引擎",
                List.of("/metrics", "/metric-apply", "/semantic")));
        services.add(inferServiceHealthFromApiLogs(3, "数据采集服务",
                List.of("/datasource", "/pipeline")));
        services.add(inferServiceHealthFromApiLogs(4, "模型推理服务",
                List.of("/ai", "/query", "/metric-parser", "/schema-mapper")));
        services.add(inferServiceHealthFromApiLogs(5, "调度服务",
                List.of("/schedule")));

        return services;
    }

    private Map<String, Object> inferServiceHealthFromApiLogs(int id, String name, List<String> endpointPrefixes) {
        Map<String, Object> service = new HashMap<>();
        service.put("id", id);
        service.put("name", name);
        service.put("lastCheck", new Date());

        List<Map<String, Object>> relevantLogs = new ArrayList<>();
        for (Map<String, Object> logEntry : apiLogs) {
            String endpoint = (String) logEntry.get("endpoint");
            if (endpoint != null) {
                for (String prefix : endpointPrefixes) {
                    if (endpoint.startsWith(prefix) || endpoint.contains(prefix)) {
                        relevantLogs.add(logEntry);
                        break;
                    }
                }
            }
        }

        if (relevantLogs.isEmpty()) {
            service.put("status", "UNKNOWN");
            service.put("responseTime", 0);
            service.put("errorRate", 0.0);
            service.put("uptime", "N/A");
            return service;
        }

        long totalCalls = relevantLogs.size();
        long errorCalls = 0;
        long totalResponseTime = 0;
        for (Map<String, Object> logEntry : relevantLogs) {
            if (Boolean.TRUE.equals(logEntry.get("isError"))) {
                errorCalls++;
            }
            Object rt = logEntry.get("responseTime");
            if (rt instanceof Number) {
                totalResponseTime += ((Number) rt).longValue();
            }
        }

        double avgResponseTime = totalCalls > 0 ? (double) totalResponseTime / totalCalls : 0;
        double errorRate = totalCalls > 0 ? (double) errorCalls / totalCalls * 100 : 0;
        double uptime = 100 - errorRate;

        String status;
        if (errorRate > 20) {
            status = "DOWN";
        } else if (errorRate > 5 || avgResponseTime > 5000) {
            status = "DEGRADED";
        } else {
            status = "UP";
        }

        service.put("status", status);
        service.put("responseTime", Math.round(avgResponseTime));
        service.put("errorRate", Math.round(errorRate * 100.0) / 100.0);
        service.put("uptime", String.format("%.2f%%", uptime));

        return service;
    }

    @Override
    public Map<String, Object> getDatabaseMetrics() {
        Map<String, Object> metrics = new HashMap<>();

        try {
            Connection connection = dataSource.getConnection();

            DatabaseMetaData metaData = connection.getMetaData();
            metrics.put("databaseProductName", metaData.getDatabaseProductName());
            metrics.put("databaseProductVersion", metaData.getDatabaseProductVersion());
            metrics.put("driverName", metaData.getDriverName());
            metrics.put("driverVersion", metaData.getDriverVersion());

            connection.close();

            if (dataSource instanceof HikariDataSource hikariDataSource) {
                HikariPoolMXBean poolBean = hikariDataSource.getHikariPoolMXBean();
                if (poolBean != null) {
                    metrics.put("totalConnections", poolBean.getTotalConnections());
                    metrics.put("activeConnections", poolBean.getActiveConnections());
                    metrics.put("idleConnections", poolBean.getIdleConnections());
                } else {
                    metrics.put("totalConnections", 0);
                    metrics.put("activeConnections", 0);
                    metrics.put("idleConnections", 0);
                }
            } else {
                metrics.put("totalConnections", 0);
                metrics.put("activeConnections", 0);
                metrics.put("idleConnections", 0);
            }

            metrics.put("timestamp", System.currentTimeMillis());
        } catch (Exception e) {
            log.error("获取数据库指标失败", e);
            metrics.put("error", "获取数据库指标失败");
        }

        return metrics;
    }

    @Override
    public Map<String, Object> getCacheMetrics() {
        Map<String, Object> metrics = new HashMap<>();
        
        try {
            RedisConnectionFactory connectionFactory = redisTemplate.getConnectionFactory();
            if (connectionFactory != null) {
                var connection = connectionFactory.getConnection();
                
                Properties info = connection.serverCommands().info("memory");
                if (info != null) {
                    metrics.put("usedMemory", info.getProperty("used_memory"));
                    metrics.put("usedMemoryHuman", info.getProperty("used_memory_human"));
                    metrics.put("usedMemoryPeak", info.getProperty("used_memory_peak"));
                    metrics.put("usedMemoryPeakHuman", info.getProperty("used_memory_peak_human"));
                }
                
                Properties stats = connection.serverCommands().info("stats");
                if (stats != null) {
                    String keyspaceHits = stats.getProperty("keyspace_hits", "0");
                    String keyspaceMisses = stats.getProperty("keyspace_misses", "0");
                    long hits = Long.parseLong(keyspaceHits);
                    long misses = Long.parseLong(keyspaceMisses);
                    long total = hits + misses;
                    double hitRate = total > 0 ? (double) hits / total * 100 : 0;
                    
                    metrics.put("keyspaceHits", hits);
                    metrics.put("keyspaceMisses", misses);
                    metrics.put("hitRate", Math.round(hitRate * 100.0) / 100.0);
                }
                
                Long dbSize = connection.dbSize();
                metrics.put("dbSize", dbSize);
                
                connection.close();
            }
            
            metrics.put("timestamp", System.currentTimeMillis());
        } catch (Exception e) {
            log.error("获取缓存指标失败", e);
            metrics.put("error", "获取缓存指标失败");
        }
        
        return metrics;
    }

    @Override
    public Map<String, Object> getApiMetrics() {
        Map<String, Object> metrics = new HashMap<>();
        
        long totalCalls = apiCallCount.get();
        long totalErrors = apiErrorCount.get();
        long totalTime = totalResponseTime.get();
        double avgResponseTime = totalCalls > 0 ? (double) totalTime / totalCalls : 0;
        double errorRate = totalCalls > 0 ? (double) totalErrors / totalCalls * 100 : 0;
        
        metrics.put("totalCalls", totalCalls);
        metrics.put("totalErrors", totalErrors);
        metrics.put("successRate", Math.round((100 - errorRate) * 100.0) / 100.0);
        metrics.put("errorRate", Math.round(errorRate * 100.0) / 100.0);
        metrics.put("avgResponseTime", Math.round(avgResponseTime * 100.0) / 100.0);
        metrics.put("totalResponseTime", totalTime);
        metrics.put("timestamp", System.currentTimeMillis());
        
        return metrics;
    }
    
    @Override
    public void recordApiCall(long responseTime, boolean isError, String endpoint) {
        apiCallCount.incrementAndGet();
        totalResponseTime.addAndGet(responseTime);
        if (isError) {
            apiErrorCount.incrementAndGet();
        }
        
        Map<String, Object> logEntry = new LinkedHashMap<>();
        logEntry.put("timestamp", System.currentTimeMillis());
        logEntry.put("endpoint", endpoint);
        logEntry.put("responseTime", responseTime);
        logEntry.put("isError", isError);
        
        apiLogs.addFirst(logEntry);
        while (apiLogs.size() > MAX_LOG_ENTRIES) {
            apiLogs.pollLast();
        }
    }

    @Override
    public List<Map<String, Object>> getRecentApiLogs() {
        return new ArrayList<>(apiLogs);
    }

    @Override
    public Map<String, Object> getJvmDetails() {
        Map<String, Object> details = new LinkedHashMap<>();
        
        RuntimeMXBean runtimeBean = ManagementFactory.getRuntimeMXBean();
        MemoryMXBean memoryBean = ManagementFactory.getMemoryMXBean();
        List<MemoryPoolMXBean> memoryPoolBeans = ManagementFactory.getMemoryPoolMXBeans();
        List<GarbageCollectorMXBean> gcBeans = ManagementFactory.getGarbageCollectorMXBeans();
        
        details.put("vmName", runtimeBean.getVmName());
        details.put("vmVersion", runtimeBean.getVmVersion());
        details.put("vmVendor", runtimeBean.getVmVendor());
        details.put("startTime", runtimeBean.getStartTime());
        details.put("uptime", runtimeBean.getUptime());
        details.put("inputArguments", runtimeBean.getInputArguments());
        
        Map<String, Object> heapMemory = new LinkedHashMap<>();
        heapMemory.put("max", memoryBean.getHeapMemoryUsage().getMax());
        heapMemory.put("used", memoryBean.getHeapMemoryUsage().getUsed());
        heapMemory.put("committed", memoryBean.getHeapMemoryUsage().getCommitted());
        heapMemory.put("init", memoryBean.getHeapMemoryUsage().getInit());
        details.put("heapMemory", heapMemory);
        
        Map<String, Object> nonHeapMemory = new LinkedHashMap<>();
        nonHeapMemory.put("max", memoryBean.getNonHeapMemoryUsage().getMax());
        nonHeapMemory.put("used", memoryBean.getNonHeapMemoryUsage().getUsed());
        nonHeapMemory.put("committed", memoryBean.getNonHeapMemoryUsage().getCommitted());
        nonHeapMemory.put("init", memoryBean.getNonHeapMemoryUsage().getInit());
        details.put("nonHeapMemory", nonHeapMemory);
        
        List<Map<String, Object>> memoryPools = new ArrayList<>();
        for (MemoryPoolMXBean pool : memoryPoolBeans) {
            Map<String, Object> poolInfo = new LinkedHashMap<>();
            poolInfo.put("name", pool.getName());
            poolInfo.put("type", pool.getType().name());
            poolInfo.put("used", pool.getUsage().getUsed());
            poolInfo.put("max", pool.getUsage().getMax());
            memoryPools.add(poolInfo);
        }
        details.put("memoryPools", memoryPools);
        
        List<Map<String, Object>> gcCollectors = new ArrayList<>();
        for (GarbageCollectorMXBean gc : gcBeans) {
            Map<String, Object> gcInfo = new LinkedHashMap<>();
            gcInfo.put("name", gc.getName());
            gcInfo.put("collectionCount", gc.getCollectionCount());
            gcInfo.put("collectionTime", gc.getCollectionTime());
            gcCollectors.add(gcInfo);
        }
        details.put("garbageCollectors", gcCollectors);
        
        return details;
    }

    @Override
    public Map<String, Object> getThreadMetrics() {
        Map<String, Object> metrics = new LinkedHashMap<>();
        
        ThreadMXBean threadBean = ManagementFactory.getThreadMXBean();
        
        metrics.put("threadCount", threadBean.getThreadCount());
        metrics.put("peakThreadCount", threadBean.getPeakThreadCount());
        metrics.put("daemonThreadCount", threadBean.getDaemonThreadCount());
        metrics.put("totalStartedThreadCount", threadBean.getTotalStartedThreadCount());
        
        Map<String, Object> threadStates = new LinkedHashMap<>();
        threadStates.put("new", 0);
        threadStates.put("runnable", 0);
        threadStates.put("blocked", 0);
        threadStates.put("waiting", 0);
        threadStates.put("timedWaiting", 0);
        threadStates.put("terminated", 0);
        
        long[] threadIds = threadBean.getAllThreadIds();
        ThreadInfo[] threadInfos = threadBean.getThreadInfo(threadIds);
        
        for (ThreadInfo info : threadInfos) {
            if (info != null) {
                String state = info.getThreadState().name().toLowerCase();
                threadStates.merge(state, 1, (a, b) -> ((Integer) a) + ((Integer) b));
            }
        }
        
        metrics.put("threadStates", threadStates);
        
        return metrics;
    }

    @Override
    public Map<String, Object> getDiskMetrics() {
        Map<String, Object> metrics = new LinkedHashMap<>();
        
        File[] roots = File.listRoots();
        List<Map<String, Object>> partitions = new ArrayList<>();
        
        for (File root : roots) {
            Map<String, Object> partition = new LinkedHashMap<>();
            partition.put("path", root.getAbsolutePath());
            partition.put("totalSpace", root.getTotalSpace());
            partition.put("freeSpace", root.getFreeSpace());
            partition.put("usableSpace", root.getUsableSpace());
            
            long total = root.getTotalSpace();
            long used = total - root.getFreeSpace();
            double usage = total > 0 ? (double) used / total * 100 : 0;
            partition.put("usagePercent", Math.round(usage * 100.0) / 100.0);
            
            partitions.add(partition);
        }
        
        metrics.put("partitions", partitions);
        metrics.put("timestamp", System.currentTimeMillis());
        
        return metrics;
    }

    @Override
    public Map<String, Object> getHealthSummary() {
        Map<String, Object> summary = new LinkedHashMap<>();
        
        List<Map<String, Object>> services = getServiceHealth();
        long upCount = services.stream()
                .filter(s -> "UP".equalsIgnoreCase((String) s.get("status")))
                .count();
        long downCount = services.size() - upCount;
        
        Map<String, Object> systemMetrics = getSystemMetrics();
        double cpuUsage = (Double) ((Map<?, ?>) systemMetrics.get("cpu")).get("usage");
        double memoryUsage = (Double) ((Map<?, ?>) systemMetrics.get("memory")).get("usage");
        
        String overallStatus = "HEALTHY";
        if (downCount > 0) {
            overallStatus = "DEGRADED";
        }
        if (cpuUsage > 90 || memoryUsage > 90) {
            overallStatus = "WARNING";
        }
        
        summary.put("overallStatus", overallStatus);
        summary.put("services", Map.of(
                "total", services.size(),
                "up", upCount,
                "down", downCount
        ));
        summary.put("system", Map.of(
                "cpuUsage", cpuUsage,
                "memoryUsage", memoryUsage
        ));
        summary.put("timestamp", System.currentTimeMillis());
        
        return summary;
    }

    @Override
    public Map<String, Object> getMonitorStats() {
        Map<String, Object> stats = new LinkedHashMap<>();

        Map<String, Object> systemMetrics = getSystemMetrics();
        Map<String, Object> cpuInfo = (Map<String, Object>) systemMetrics.get("cpu");
        Map<String, Object> memInfo = (Map<String, Object>) systemMetrics.get("memory");

        stats.put("cpuUsage", cpuInfo != null ? cpuInfo.get("usage") : 0);
        stats.put("memoryUsage", memInfo != null ? memInfo.get("usage") : 0);
        stats.put("uptime", ManagementFactory.getRuntimeMXBean().getUptime());

        Map<String, Object> apiMetrics = getApiMetrics();
        stats.put("totalRequests", apiMetrics.get("totalCalls"));
        stats.put("errorCount", apiMetrics.get("totalErrors"));

        stats.put("timestamp", System.currentTimeMillis());
        return stats;
    }
}
