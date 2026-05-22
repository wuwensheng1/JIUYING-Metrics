package com.metric.platform.core.approval.controller;

import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.approval.dto.ApprovalDTO;
import com.metric.platform.core.approval.service.ApprovalService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

@Tag(name = "审批管理")
@RestController
@RequestMapping("/approvals")
@RequiredArgsConstructor
public class ApprovalController {

    private final ApprovalService approvalService;

    @Operation(summary = "待审批列表")
    @GetMapping("/pending")
    public Result<PageResult<ApprovalDTO>> listPending(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return Result.success(approvalService.listPending(page, size));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "我的申请列表")
    @GetMapping("/my")
    public Result<PageResult<ApprovalDTO>> listMyApplications(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        Long userId = getCurrentUserId();
        return Result.success(approvalService.listByApplicant(userId, page, size));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "审批详情")
    @GetMapping("/{id}")
    public Result<ApprovalDTO> get(@PathVariable Long id) {
        return Result.success(approvalService.getById(id));
    }

    @RequirePermission("approval:write")
    @AuditLog(action = "CREATE_APPROVAL", module = "approval", description = "提交审批申请")
    @Operation(summary = "提交审批申请")
    @PostMapping
    public Result<Void> create(@RequestBody ApprovalDTO.CreateRequest request) {
        Long userId = getCurrentUserId();
        String username = getCurrentUsername();
        approvalService.create(request, userId, username);
        return Result.success();
    }

    @RequirePermission("approval:write")
    @AuditLog(action = "APPROVE_APPROVAL", module = "approval", description = "审批操作")
    @Operation(summary = "审批操作(通过/拒绝)")
    @PutMapping("/{id}/approve")
    public Result<Void> approve(@PathVariable Long id, @Valid @RequestBody ApprovalDTO.ApproveRequest request) {
        Long userId = getCurrentUserId();
        String username = getCurrentUsername();
        approvalService.approve(id, userId, username, request);
        return Result.success();
    }

    @RequirePermission("approval:write")
    @AuditLog(action = "CANCEL_APPROVAL", module = "approval", description = "撤回申请")
    @Operation(summary = "撤回申请")
    @PutMapping("/{id}/cancel")
    public Result<Void> cancel(@PathVariable Long id) {
        Long userId = getCurrentUserId();
        approvalService.cancel(id, userId);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "待我审批列表")
    @GetMapping("/to-approve")
    public Result<PageResult<ApprovalDTO>> listToApprove(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        Long userId = getCurrentUserId();
        return Result.success(approvalService.listByApprover(userId, page, size));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "审批流程详情")
    @GetMapping("/{id}/flow")
    public Result<ApprovalDTO.ApprovalFlow> getApprovalFlow(@PathVariable Long id) {
        return Result.success(approvalService.getApprovalFlow(id));
    }

    @RequirePermission("approval:write")
    @AuditLog(action = "ESCALATE_APPROVAL", module = "approval", description = "升级审批")
    @Operation(summary = "升级审批")
    @PutMapping("/{id}/escalate")
    public Result<Void> escalate(@PathVariable Long id, @RequestBody ApprovalDTO.EscalateRequest request) {
        Long userId = getCurrentUserId();
        approvalService.escalate(id, userId, request);
        return Result.success();
    }

    @Operation(summary = "审批统计")
    @GetMapping("/statistics")
    public Result<java.util.Map<String, Object>> getStatistics() {
        return Result.success(approvalService.getApprovalStatistics());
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
