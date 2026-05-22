package com.metric.platform.core.metric.controller;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.metric.dto.MetricBriefDTO;
import com.metric.platform.core.metric.dto.MetricCatalogDTO;
import com.metric.platform.core.metric.dto.MetricCatalogStatisticsDTO;
import com.metric.platform.core.metric.dto.MetricDTO;
import com.metric.platform.core.metric.service.MetricCatalogService;
import com.metric.platform.core.metric.service.MetricService;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "指标目录")
@RestController
@RequestMapping("/metrics/catalog")
@RequiredArgsConstructor
public class MetricCatalogController {

    private final MetricCatalogService catalogService;
    private final MetricService metricService;

    @RequirePermission("metric:read")
    @Operation(summary = "指标市场首页(分类+热门+最新+统计)")
    @GetMapping
    public Result<MetricCatalogDTO> getCatalog() {
        return Result.success(catalogService.getCatalog());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "指标搜索(多条件筛选)")
    @GetMapping("/search")
    public Result<PageResult<MetricDTO>> search(MetricCatalogDTO.SearchRequest request) {
        return Result.success(catalogService.search(request));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "指标画像详情(含血缘+版本+消费)")
    @GetMapping("/{id}/profile")
    public Result<MetricCatalogDTO.MetricProfile> getProfile(@PathVariable Long id) {
        return Result.success(catalogService.getProfile(id));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "指标统计概览")
    @GetMapping("/statistics")
    public Result<MetricCatalogStatisticsDTO> getStatistics() {
        return Result.success(catalogService.getStatistics());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "业务域列表(筛选下拉)")
    @GetMapping("/domains")
    public Result<List<String>> listDomains() {
        return Result.success(catalogService.listBusinessDomains());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "分类列表(筛选下拉)")
    @GetMapping("/categories")
    public Result<List<String>> listCategories() {
        return Result.success(catalogService.listCategories());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "热门指标推荐")
    @GetMapping("/hot")
    public Result<List<MetricBriefDTO>> getHotMetrics(@RequestParam(defaultValue = "10") int topN) {
        return Result.success(metricService.getHotMetrics(topN));
    }
}
