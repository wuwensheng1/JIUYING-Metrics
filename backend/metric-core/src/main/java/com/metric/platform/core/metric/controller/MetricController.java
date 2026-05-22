package com.metric.platform.core.metric.controller;

import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.metric.dto.MetricDTO;
import com.metric.platform.core.metric.dto.MetricRatingDTO;
import com.metric.platform.core.metric.service.MetricService;
import com.metric.platform.core.metric.service.VersionService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "指标管理")
@RestController
@RequestMapping("/metrics")
@RequiredArgsConstructor
public class MetricController {

    private final MetricService metricService;
    private final VersionService versionService;

    @RequirePermission("metric:read")
    @Operation(summary = "指标列表(分页+筛选)")
    @GetMapping
    public Result<PageResult<MetricDTO>> list(MetricDTO.QueryRequest request) {
        return Result.success(metricService.listMetrics(request));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "指标详情")
    @GetMapping("/{id}")
    public Result<MetricDTO> get(@PathVariable Long id) {
        metricService.incrementViewCount(id);
        return Result.success(metricService.getMetricById(id));
    }

    @Operation(summary = "创建指标")
    @PostMapping
    @RequirePermission("metric:write")
    @AuditLog(action = "CREATE_METRIC", module = "metric", description = "创建指标")
    public Result<Void> create(@Valid @RequestBody MetricDTO.CreateRequest request) {
        metricService.createMetric(request);
        return Result.success();
    }

    @Operation(summary = "更新指标")
    @PutMapping("/{id}")
    @RequirePermission("metric:write")
    @AuditLog(action = "UPDATE_METRIC", module = "metric", description = "更新指标")
    public Result<Void> update(@PathVariable Long id, @Valid @RequestBody MetricDTO.UpdateRequest request) {
        metricService.updateMetric(id, request);
        return Result.success();
    }

    @Operation(summary = "删除指标")
    @DeleteMapping("/{id}")
    @RequirePermission("metric:delete")
    @AuditLog(action = "DELETE_METRIC", module = "metric", description = "删除指标")
    public Result<Void> delete(@PathVariable Long id) {
        metricService.deleteMetric(id);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "BATCH_CLASSIFY_METRIC", module = "metric", description = "批量分类")
    @Operation(summary = "批量分类")
    @PutMapping("/batch/classify")
    public Result<Void> batchClassify(@RequestBody MetricDTO.BatchClassifyRequest request) {
        metricService.batchClassify(request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "BATCH_TAG_METRIC", module = "metric", description = "批量打标签")
    @Operation(summary = "批量打标签")
    @PutMapping("/batch/tag")
    public Result<Void> batchTag(@Valid @RequestBody MetricDTO.BatchTagRequest request) {
        metricService.batchTag(request);
        return Result.success();
    }

    @Operation(summary = "批量删除")
    @DeleteMapping("/batch")
    @RequirePermission("metric:delete")
    @AuditLog(action = "BATCH_DELETE_METRIC", module = "metric", description = "批量删除指标")
    public Result<Void> batchDelete(@RequestBody List<Long> ids) {
        metricService.batchDelete(ids);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "UPDATE_METRIC_LIFECYCLE", module = "metric", description = "更新指标生命周期")
    @Operation(summary = "更新指标生命周期")
    @PutMapping("/{id}/lifecycle")
    public Result<Void> updateLifecycle(@PathVariable Long id, @Valid @RequestBody MetricDTO.LifecycleRequest request) {
        metricService.updateLifecycle(id, request);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "订阅指标")
    @PostMapping("/{id}/subscribe")
    public Result<Void> subscribe(@PathVariable Long id) {
        metricService.incrementSubscribeCount(id);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "获取指标版本列表")
    @GetMapping("/{id}/versions")
    public Result<Map<String, Object>> getVersions(@PathVariable Long id) {
        return Result.success(versionService.getVersions(id));
    }

    @Operation(summary = "指标版本回滚")
    @PostMapping("/{id}/rollback/{versionId}")
    @RequirePermission("metric:write")
    @AuditLog(action = "ROLLBACK_METRIC", module = "metric", description = "指标版本回滚")
    public Result<Void> rollback(@PathVariable Long id, @PathVariable Long versionId) {
        versionService.rollback(id, versionId);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "获取当前用户评价记录")
    @GetMapping("/ratings/my")
    public Result<List<MetricRatingDTO>> getMyRatings() {
        Long userId = getCurrentUserId();
        return Result.success(metricService.getMyRatings(userId));
    }

    @RequirePermission("metric:read")
    @AuditLog(action = "SUBMIT_METRIC_RATING", module = "metric", description = "提交指标评分")
    @Operation(summary = "提交指标评分")
    @PostMapping("/{id}/ratings")
    public Result<MetricRatingDTO> submitRating(@PathVariable Long id, @Valid @RequestBody MetricRatingDTO.SubmitRequest request) {
        Long userId = getCurrentUserId();
        String username = getCurrentUsername();
        return Result.success(metricService.submitRating(id, userId, username, request));
    }

    private Long getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getDetails() instanceof Long) {
            return (Long) auth.getDetails();
        }
        throw new BusinessException(401, "未登录或登录已过期");
    }

    private String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) {
            throw new BusinessException(401, "未登录或登录已过期");
        }
        return auth.getName();
    }
}
