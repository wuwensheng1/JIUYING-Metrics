package com.metric.platform.core.metric.controller;

import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.metric.dto.MetricApplyDTO;
import com.metric.platform.core.metric.service.MetricApplyService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@Tag(name = "指标申请管理")
@RestController
@RequestMapping("/metric-apply")
@RequiredArgsConstructor
public class MetricApplyController {

    private final MetricApplyService metricApplyService;

    @RequirePermission("metric:read")
    @AuditLog(action = "SUBMIT_METRIC_APPLY", module = "metric", description = "提交指标申请")
    @Operation(summary = "提交指标申请")
    @PostMapping
    public Result<Long> submitApply(@RequestBody MetricApplyDTO.ApplyRequest request) {
        Long userId = getCurrentUserId();
        String userName = getCurrentUsername();
        Long applyId = metricApplyService.submitApply(request, userId, userName);
        return Result.success(applyId);
    }

    @RequirePermission("metric:read")
    @Operation(summary = "我的申请列表")
    @GetMapping("/my")
    public Result<PageResult<MetricApplyDTO>> listMyApplies(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        Long userId = getCurrentUserId();
        return Result.success(metricApplyService.listMyApplies(userId, page, size));
    }

    @RequirePermission("approval:write")
    @Operation(summary = "待审批列表")
    @GetMapping("/pending")
    public Result<PageResult<MetricApplyDTO>> listPendingApplies(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return Result.success(metricApplyService.listPendingApplies(page, size));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "申请详情")
    @GetMapping("/{id}")
    public Result<MetricApplyDTO> getApply(@PathVariable Long id) {
        return Result.success(metricApplyService.getById(id));
    }

    @RequirePermission("approval:write")
    @AuditLog(action = "APPROVE_METRIC_APPLY", module = "metric", description = "审批通过指标申请")
    @Operation(summary = "审批通过")
    @PostMapping("/{id}/approve")
    public Result<Void> approve(@PathVariable Long id, @RequestBody MetricApplyDTO.ApproveRequest request) {
        Long approverId = getCurrentUserId();
        String approverName = getCurrentUsername();
        metricApplyService.approve(id, request, approverId, approverName);
        return Result.success();
    }

    @RequirePermission("approval:write")
    @AuditLog(action = "REJECT_METRIC_APPLY", module = "metric", description = "审批拒绝指标申请")
    @Operation(summary = "审批拒绝")
    @PostMapping("/{id}/reject")
    public Result<Void> reject(@PathVariable Long id, @Valid @RequestBody MetricApplyDTO.RejectRequest request) {
        Long approverId = getCurrentUserId();
        String approverName = getCurrentUsername();
        metricApplyService.reject(id, request, approverId, approverName);
        return Result.success();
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
