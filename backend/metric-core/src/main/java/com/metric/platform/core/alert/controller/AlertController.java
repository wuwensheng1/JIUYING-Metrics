package com.metric.platform.core.alert.controller;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.alert.dto.AlertDTO;
import com.metric.platform.core.alert.dto.AlertStatisticsDTO;
import com.metric.platform.core.alert.service.AlertService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import java.util.List;

@Tag(name = "告警管理")
@RestController
@RequestMapping("/alert")
@RequiredArgsConstructor
public class AlertController {

    private final AlertService alertService;

    @RequirePermission("metric:read")
    @Operation(summary = "告警规则列表")
    @GetMapping("/rules")
    public Result<PageResult<AlertDTO.AlertRuleDTO>> listRules(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return Result.success(alertService.listRules(page, size));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "CREATE_ALERT_RULE", module = "alert", description = "创建告警规则")
    @Operation(summary = "创建告警规则")
    @PostMapping("/rules")
    public Result<Void> createRule(@Valid @RequestBody AlertDTO.CreateRequest request) {
        alertService.createRule(request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "UPDATE_ALERT_RULE", module = "alert", description = "更新告警规则")
    @Operation(summary = "更新告警规则")
    @PutMapping("/rules/{id}")
    public Result<Void> updateRule(@PathVariable Long id, @Valid @RequestBody AlertDTO.UpdateRequest request) {
        alertService.updateRule(id, request);
        return Result.success();
    }

    @RequirePermission("metric:delete")
    @AuditLog(action = "DELETE_ALERT_RULE", module = "alert", description = "删除告警规则")
    @Operation(summary = "删除告警规则")
    @DeleteMapping("/rules/{id}")
    public Result<Void> deleteRule(@PathVariable Long id) {
        alertService.deleteRule(id);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "告警历史列表(分页+状态筛选)")
    @GetMapping("/history")
    public Result<PageResult<AlertDTO.AlertHistoryDTO>> listHistory(AlertDTO.HistoryQueryRequest request) {
        return Result.success(alertService.listHistory(request));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "HANDLE_ALERT", module = "alert", description = "处理告警")
    @Operation(summary = "处理告警(确认/修复/复检/关闭/忽略)")
    @PutMapping("/history/{id}/handle")
    public Result<Void> handleAlert(@PathVariable Long id, @Valid @RequestBody AlertDTO.HandleRequest request) {
        alertService.handleAlert(id, request);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @AuditLog(action = "CHECK_ALERTS", module = "alert", description = "手动触发告警检查")
    @Operation(summary = "手动触发告警检查")
    @PostMapping("/check")
    public Result<Integer> checkAlerts() {
        return Result.success(alertService.checkAlerts());
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "BATCH_HANDLE_ALERTS", module = "alert", description = "批量处理告警")
    @Operation(summary = "批量处理告警")
    @PostMapping("/history/batch-handle")
    public Result<Void> batchHandleAlerts(@RequestBody AlertDTO.BatchHandleRequest request) {
        alertService.batchHandleAlerts(request.getAlertIds(), request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "PROCESS_ESCALATION", module = "alert", description = "处理告警升级")
    @Operation(summary = "处理告警升级")
    @PostMapping("/escalation/process")
    public Result<Void> processEscalation(@RequestBody AlertDTO.EscalationProcessRequest request) {
        alertService.processEscalation(request);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "告警统计")
    @GetMapping("/statistics")
    public Result<AlertStatisticsDTO> getStatistics() {
        return Result.success(alertService.getAlertStatistics());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "最近告警列表")
    @GetMapping("/recent")
    public Result<java.util.List<AlertDTO.AlertHistoryDTO>> listRecentAlerts(@RequestParam(defaultValue = "10") int limit) {
        return Result.success(alertService.listRecentAlerts(limit));
    }
}
