package com.metric.platform.core.metric.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.metric.dto.LineageDTO;
import com.metric.platform.core.metric.service.LineageService;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "指标血缘")
@RestController
@RequestMapping("/lineage")
@RequiredArgsConstructor
public class LineageController {

    private final LineageService lineageService;

    @RequirePermission("metric:read")
    @Operation(summary = "获取指标血缘关系")
    @GetMapping("/{metricCode}")
    public Result<LineageDTO> getLineage(@PathVariable String metricCode) {
        return Result.success(lineageService.getLineage(metricCode));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "获取上游依赖")
    @GetMapping("/{metricCode}/upstream")
    public Result<List<LineageDTO.LineageNode>> getUpstream(@PathVariable String metricCode) {
        return Result.success(lineageService.getUpstream(metricCode));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "获取下游影响")
    @GetMapping("/{metricCode}/downstream")
    public Result<List<LineageDTO.LineageNode>> getDownstream(@PathVariable String metricCode) {
        return Result.success(lineageService.getDownstream(metricCode));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "影响分析")
    @PostMapping("/impact-analysis")
    public Result<LineageDTO.ImpactAnalysisResult> analyzeImpact(@RequestBody LineageDTO.ImpactAnalysisRequest request) {
        return Result.success(lineageService.analyzeImpact(request.getMetricCode()));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "搜索指标")
    @GetMapping("/search")
    public Result<List<LineageDTO.MetricSearchResult>> searchMetrics(@RequestParam(required = false) String keyword) {
        return Result.success(lineageService.searchMetrics(keyword));
    }
}
