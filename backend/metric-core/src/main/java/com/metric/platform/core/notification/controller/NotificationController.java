package com.metric.platform.core.notification.controller;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.notification.dto.NotificationDTO;
import com.metric.platform.core.notification.service.NotificationService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import com.metric.platform.core.security.annotation.RequireRole;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "消息通知管理")
@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @RequirePermission("metric:read")
    @Operation(summary = "消息列表(分页+筛选)")
    @GetMapping
    public Result<PageResult<NotificationDTO>> list(NotificationDTO.QueryRequest request) {
        return Result.success(notificationService.listNotifications(request));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "消息详情")
    @GetMapping("/{id}")
    public Result<NotificationDTO> getById(@PathVariable Long id) {
        return Result.success(notificationService.getById(id));
    }

    @RequireRole("admin")
    @AuditLog(action = "CREATE_NOTIFICATION", module = "notification", description = "创建消息")
    @Operation(summary = "创建消息")
    @PostMapping
    public Result<Void> create(@RequestBody NotificationDTO.CreateRequest request) {
        notificationService.create(request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "markAsRead", module = "notification")
    @Operation(summary = "标记已读")
    @PutMapping("/{id}/read")
    public Result<Void> markAsRead(@PathVariable Long id) {
        notificationService.markAsRead(id);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "markAllAsRead", module = "notification")
    @Operation(summary = "全部标记已读")
    @PutMapping("/read-all")
    public Result<Void> markAllAsRead() {
        notificationService.markAllAsRead();
        return Result.success();
    }

    @RequirePermission("metric:delete")
    @AuditLog(action = "delete", module = "notification")
    @Operation(summary = "删除消息")
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        notificationService.delete(id);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "未读消息数")
    @GetMapping("/unread-count")
    public Result<Integer> getUnreadCount() {
        return Result.success(notificationService.getUnreadCount());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "推送规则列表")
    @GetMapping("/push-rules")
    public Result<List<NotificationDTO.PushRuleItem>> listPushRules() {
        return Result.success(notificationService.listPushRules());
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "CREATE_PUSH_RULE", module = "notification", description = "创建推送规则")
    @Operation(summary = "创建推送规则")
    @PostMapping("/push-rules")
    public Result<Void> createPushRule(@Valid @RequestBody NotificationDTO.PushRuleCreateRequest request) {
        notificationService.createPushRule(request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "UPDATE_PUSH_RULE", module = "notification", description = "更新推送规则")
    @Operation(summary = "更新推送规则")
    @PutMapping("/push-rules/{id}")
    public Result<Void> updatePushRule(@PathVariable Long id, @Valid @RequestBody NotificationDTO.PushRuleUpdateRequest request) {
        notificationService.updatePushRule(id, request);
        return Result.success();
    }

    @RequirePermission("metric:delete")
    @AuditLog(action = "DELETE_PUSH_RULE", module = "notification", description = "删除推送规则")
    @Operation(summary = "删除推送规则")
    @DeleteMapping("/push-rules/{id}")
    public Result<Void> deletePushRule(@PathVariable Long id) {
        notificationService.deletePushRule(id);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "TOGGLE_PUSH_RULE", module = "notification", description = "启用/禁用推送规则")
    @Operation(summary = "启用/禁用推送规则")
    @PutMapping("/push-rules/{id}/toggle")
    public Result<Void> togglePushRule(@PathVariable Long id, @RequestParam String status) {
        notificationService.togglePushRule(id, status);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "推送渠道列表")
    @GetMapping("/push-channels")
    public Result<List<NotificationDTO.PushChannelItem>> listPushChannels() {
        return Result.success(notificationService.listPushChannels());
    }

    @RequireRole("admin")
    @AuditLog(action = "UPDATE_PUSH_CHANNEL", module = "notification", description = "更新推送渠道")
    @Operation(summary = "更新推送渠道")
    @PutMapping("/push-channels/{id}")
    public Result<Void> updatePushChannel(@PathVariable Long id, @Valid @RequestBody NotificationDTO.PushChannelUpdateRequest request) {
        notificationService.updatePushChannel(id, request);
        return Result.success();
    }
}
