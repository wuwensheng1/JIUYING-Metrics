package com.metric.platform.core.monitor.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.monitor.service.MonitorService;
import com.metric.platform.core.security.annotation.RequireRole;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "系统监控")
@RestController
@RequestMapping("/system/monitor")
@RequiredArgsConstructor
public class MonitorController {

    private final MonitorService monitorService;

    @RequireRole("admin")
    @Operation(summary = "系统指标")
    @GetMapping("/metrics")
    public Result<Map<String, Object>> getSystemMetrics() {
        return Result.success(monitorService.getSystemMetrics());
    }

    @RequireRole("admin")
    @Operation(summary = "服务健康")
    @GetMapping("/health")
    public Result<List<Map<String, Object>>> getServiceHealth() {
        return Result.success(monitorService.getServiceHealth());
    }

    @RequireRole("admin")
    @Operation(summary = "数据库指标")
    @GetMapping("/database")
    public Result<Map<String, Object>> getDatabaseMetrics() {
        return Result.success(monitorService.getDatabaseMetrics());
    }

    @RequireRole("admin")
    @Operation(summary = "缓存指标")
    @GetMapping("/cache")
    public Result<Map<String, Object>> getCacheMetrics() {
        return Result.success(monitorService.getCacheMetrics());
    }

    @RequireRole("admin")
    @Operation(summary = "API指标")
    @GetMapping("/api")
    public Result<Map<String, Object>> getApiMetrics() {
        return Result.success(monitorService.getApiMetrics());
    }

    @RequireRole("admin")
    @Operation(summary = "JVM详细信息")
    @GetMapping("/jvm")
    public Result<Map<String, Object>> getJvmDetails() {
        return Result.success(monitorService.getJvmDetails());
    }

    @RequireRole("admin")
    @Operation(summary = "线程指标")
    @GetMapping("/threads")
    public Result<Map<String, Object>> getThreadMetrics() {
        return Result.success(monitorService.getThreadMetrics());
    }

    @RequireRole("admin")
    @Operation(summary = "磁盘指标")
    @GetMapping("/disk")
    public Result<Map<String, Object>> getDiskMetrics() {
        return Result.success(monitorService.getDiskMetrics());
    }

    @RequireRole("admin")
    @Operation(summary = "健康摘要")
    @GetMapping("/health-summary")
    public Result<Map<String, Object>> getHealthSummary() {
        return Result.success(monitorService.getHealthSummary());
    }

    @RequireRole("admin")
    @Operation(summary = "最近API日志")
    @GetMapping("/api/logs")
    public Result<List<Map<String, Object>>> getRecentApiLogs() {
        return Result.success(monitorService.getRecentApiLogs());
    }

    @RequireRole("admin")
    @Operation(summary = "监控统计概览")
    @GetMapping("/stats")
    public Result<Map<String, Object>> getMonitorStats() {
        return Result.success(monitorService.getMonitorStats());
    }
}
