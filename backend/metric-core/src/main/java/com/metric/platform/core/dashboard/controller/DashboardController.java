package com.metric.platform.core.dashboard.controller;

import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.dashboard.dto.DashboardDTO;
import com.metric.platform.core.dashboard.service.DashboardService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import jakarta.validation.Valid;

@Tag(name = "看板管理")
@RestController
@RequestMapping("/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    @RequirePermission("metric:read")
    @Operation(summary = "获取用户看板列表")
    @GetMapping("/list")
    public Result<List<DashboardDTO>> listByUser() {
        Long userId = getCurrentUserId();
        return Result.success(dashboardService.listByUser(userId));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "获取看板详情")
    @GetMapping("/{id}")
    public Result<DashboardDTO> getById(@PathVariable Long id) {
        return Result.success(dashboardService.getById(id));
    }

    @Operation(summary = "创建看板")
    @PostMapping
    @RequirePermission("metric:write")
    @AuditLog(action = "create", module = "dashboard")
    public Result<Long> create(@Valid @RequestBody DashboardDTO.DashboardRequest request) {
        return Result.success(dashboardService.create(request));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "updateLayout", module = "dashboard")
    @Operation(summary = "更新布局")
    @PutMapping("/{id}/layout")
    public Result<Void> updateLayout(@PathVariable Long id, @RequestBody String layout) {
        dashboardService.updateLayout(id, layout);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "updateCards", module = "dashboard")
    @Operation(summary = "更新卡片")
    @PutMapping("/{id}/cards")
    public Result<Void> updateCards(@PathVariable Long id, @RequestBody String cards) {
        dashboardService.updateCards(id, cards);
        return Result.success();
    }

    @Operation(summary = "删除看板")
    @DeleteMapping("/{id}")
    @RequirePermission("metric:write")
    @AuditLog(action = "delete", module = "dashboard")
    public Result<Void> delete(@PathVariable Long id) {
        dashboardService.delete(id);
        return Result.success();
    }

    private Long getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getDetails() instanceof Long) {
            return (Long) authentication.getDetails();
        }
        throw new BusinessException(401, "未登录或登录已过期");
    }
}
