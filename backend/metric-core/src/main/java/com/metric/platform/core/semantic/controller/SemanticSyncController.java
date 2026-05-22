package com.metric.platform.core.semantic.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.semantic.service.SemanticSyncService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Tag(name = "语义同步管理")
@RestController
@RequestMapping("/semantic")
@RequiredArgsConstructor
public class SemanticSyncController {

    private final SemanticSyncService semanticSyncService;

    @Operation(summary = "全量同步")
    @PostMapping("/sync/all")
    @RequirePermission("metric:write")
    public Result<Void> syncAll(@RequestParam(required = false, defaultValue = "all") String type) {
        semanticSyncService.syncAll(type);
        return Result.success();
    }

    @Operation(summary = "初始化SuperSonic")
    @PostMapping("/sync/init")
    @RequirePermission("metric:write")
    public Result<Void> initSuperSonic() {
        semanticSyncService.initSuperSonic();
        return Result.success();
    }

    @Operation(summary = "同步指标到SuperSonic")
    @PostMapping("/sync/metric/{id}")
    @RequirePermission("metric:write")
    public Result<Void> syncMetric(@PathVariable Long id, @RequestParam(defaultValue = "create") String operation) {
        semanticSyncService.syncMetric(id, operation);
        return Result.success();
    }

    @Operation(summary = "同步维度到SuperSonic")
    @PostMapping("/sync/dimension/{id}")
    @RequirePermission("metric:write")
    public Result<Void> syncDimension(@PathVariable Long id, @RequestParam(defaultValue = "create") String operation) {
        semanticSyncService.syncDimension(id, operation);
        return Result.success();
    }

    @Operation(summary = "同步数据源到SuperSonic")
    @PostMapping("/sync/datasource/{id}")
    @RequirePermission("metric:write")
    public Result<Void> syncDataSource(@PathVariable Long id, @RequestParam(defaultValue = "create") String operation) {
        semanticSyncService.syncDataSource(id, operation);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "获取同步状态")
    @GetMapping("/sync/status")
    public Result<Map<String, Object>> getSyncStatus() {
        return Result.success(semanticSyncService.getSyncStatus());
    }

    @Operation(summary = "从SuperSonic拉取所有")
    @PostMapping("/sync/pull")
    @RequirePermission("metric:write")
    public Result<Integer> pullFromSuperSonic() {
        return Result.success(semanticSyncService.pullAllFromSuperSonic());
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "pullMetrics", module = "semantic_sync")
    @Operation(summary = "从SuperSonic拉取指标")
    @PostMapping("/sync/pull/metrics")
    public Result<Integer> pullMetrics() {
        return Result.success(semanticSyncService.pullMetricsFromSuperSonic());
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "pullDimensions", module = "semantic_sync")
    @Operation(summary = "从SuperSonic拉取维度")
    @PostMapping("/sync/pull/dimensions")
    public Result<Integer> pullDimensions() {
        return Result.success(semanticSyncService.pullDimensionsFromSuperSonic());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "获取语义层差异")
    @GetMapping("/sync/diff")
    public Result<Map<String, Object>> getSemanticDiff() {
        return Result.success(semanticSyncService.getSemanticDiff());
    }

    @Operation(summary = "单个指标双向同步")
    @PostMapping("/bidirectional/{metricId}")
    @RequirePermission("metric:write")
    public Result<Void> syncBidirectional(@PathVariable Long metricId) {
        semanticSyncService.syncBidirectional(metricId);
        return Result.success();
    }

    @Operation(summary = "全量双向同步")
    @PostMapping("/bidirectional/full")
    @RequirePermission("metric:write")
    public Result<Void> fullBidirectionalSync() {
        semanticSyncService.fullBidirectionalSync();
        return Result.success();
    }
}
