package com.metric.platform.core.quality.controller;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.quality.dto.QualityDTO;
import com.metric.platform.core.quality.dto.QualityStatisticsDTO;
import com.metric.platform.core.quality.service.QualityService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import jakarta.validation.Valid;

@Tag(name = "质量管理")
@RestController
@RequestMapping("/quality")
@RequiredArgsConstructor
public class QualityController {

    private final QualityService qualityService;

    @RequirePermission("metric:read")
    @Operation(summary = "规则列表(分页+筛选)")
    @GetMapping("/rules")
    public Result<PageResult<QualityDTO.QualityRuleDTO>> listRules(QualityDTO.QueryRequest request) {
        return Result.success(qualityService.listRules(request));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "规则详情")
    @GetMapping("/rules/{id}")
    public Result<QualityDTO.QualityRuleDTO> getRule(@PathVariable Long id) {
        return Result.success(qualityService.getRuleById(id));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "CREATE_QUALITY_RULE", module = "quality", description = "创建质量规则")
    @Operation(summary = "创建规则")
    @PostMapping("/rules")
    public Result<Void> createRule(@Valid @RequestBody QualityDTO.CreateRequest request) {
        qualityService.createRule(request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "UPDATE_QUALITY_RULE", module = "quality", description = "更新质量规则")
    @Operation(summary = "更新规则")
    @PutMapping("/rules/{id}")
    public Result<Void> updateRule(@PathVariable Long id, @Valid @RequestBody QualityDTO.UpdateRequest request) {
        qualityService.updateRule(id, request);
        return Result.success();
    }

    @RequirePermission("metric:delete")
    @AuditLog(action = "DELETE_QUALITY_RULE", module = "quality", description = "删除质量规则")
    @Operation(summary = "删除规则")
    @DeleteMapping("/rules/{id}")
    public Result<Void> deleteRule(@PathVariable Long id) {
        qualityService.deleteRule(id);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "检测记录列表")
    @GetMapping("/detections")
    public Result<PageResult<QualityDTO.QualityDetectionDTO>> listDetections(QualityDTO.DetectionQueryRequest request) {
        return Result.success(qualityService.listDetections(request));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "质量趋势")
    @GetMapping("/trend")
    public Result<List<Map<String, Object>>> getQualityTrend(
            @RequestParam(required = false) Long metricId,
            @RequestParam(defaultValue = "30") int days) {
        return Result.success(qualityService.getQualityTrend(metricId, days));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "RUN_DETECTION", module = "quality", description = "手动执行检测")
    @Operation(summary = "手动执行检测")
    @PostMapping("/rules/{id}/run")
    public Result<Void> runDetection(@PathVariable Long id) {
        qualityService.runDetection(id);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "RUN_ALL_DETECTIONS", module = "quality", description = "执行所有启用的质量检测")
    @Operation(summary = "执行所有启用的质量检测")
    @PostMapping("/detections/run-all")
    public Result<Map<String, Object>> runAllDetections() {
        int passedCount = qualityService.runAllEnabledDetections();
        Map<String, Object> result = new HashMap<>();
        result.put("passedCount", passedCount);
        result.put("message", "批量检测完成");
        return Result.success(result);
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "checkCompliance", module = "quality")
    @Operation(summary = "指标合规检测")
    @PostMapping("/check-compliance")
    public Result<java.util.List<java.util.Map<String, Object>>> checkCompliance(@RequestBody QualityDTO.ComplianceCheckRequest request) {
        return Result.success(qualityService.checkCompliance(request));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "质量统计概览")
    @GetMapping("/statistics")
    public Result<QualityStatisticsDTO> getStatistics() {
        return Result.success(qualityService.getStatistics());
    }
}
