package com.metric.platform.core.system.controller;

import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.system.dto.UserDTO;
import com.metric.platform.core.system.service.UserService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequireRole;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Tag(name = "用户管理")
@RestController
@RequestMapping("/system/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @Operation(summary = "用户列表")
    @GetMapping
    public Result<PageResult<UserDTO>> list(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String keyword) {
        return Result.success(userService.listUsers(page, size, keyword));
    }

    @RequireRole("admin")
    @Operation(summary = "用户详情")
    @GetMapping("/{id}")
    public Result<UserDTO> get(@PathVariable Long id) {
        return Result.success(userService.getUserById(id));
    }

    @RequireRole("admin")
    @AuditLog(action = "CREATE_USER", module = "system", description = "创建用户")
    @Operation(summary = "创建用户")
    @PostMapping
    public Result<Void> create(@RequestBody UserDTO.CreateRequest request) {
        userService.createUser(request);
        return Result.success();
    }

    @RequireRole("admin")
    @AuditLog(action = "UPDATE_USER", module = "system", description = "更新用户")
    @Operation(summary = "更新用户")
    @PutMapping("/{id}")
    public Result<Void> update(@PathVariable Long id, @Valid @RequestBody UserDTO.UpdateRequest request) {
        userService.updateUser(id, request);
        return Result.success();
    }

    @RequireRole("admin")
    @AuditLog(action = "DELETE_USER", module = "system", description = "删除用户")
    @Operation(summary = "删除用户")
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        userService.deleteUser(id);
        return Result.success();
    }

    @RequireRole("admin")
    @AuditLog(action = "RESET_PASSWORD", module = "system", description = "重置密码")
    @Operation(summary = "重置密码")
    @PutMapping("/{id}/reset-password")
    public Result<Void> resetPassword(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String newPassword = body.get("newPassword");
        if (newPassword == null || newPassword.isEmpty()) {
            return Result.error(400, "新密码不能为空");
        }
        userService.resetPassword(id, newPassword);
        return Result.success();
    }

    @AuditLog(action = "CHANGE_PASSWORD", module = "system", description = "修改密码")
    @Operation(summary = "修改密码")
    @PutMapping("/change-password")
    public Result<Void> changePassword(@Valid @RequestBody UserDTO.ChangePasswordRequest request) {
        Long userId = getCurrentUserId();
        userService.changePassword(userId, request);
        return Result.success();
    }

    @AuditLog(action = "UPDATE_PROFILE", module = "system", description = "更新个人资料")
    @Operation(summary = "更新个人资料")
    @PutMapping("/profile")
    public Result<Void> updateProfile(@Valid @RequestBody UserDTO.ProfileUpdateRequest request) {
        Long userId = getCurrentUserId();
        userService.updateProfile(userId, request);
        return Result.success();
    }

    @AuditLog(action = "UPDATE_SETTINGS", module = "system", description = "更新用户设置")
    @Operation(summary = "更新用户设置")
    @PutMapping("/settings")
    public Result<Void> updateSettings(@Valid @RequestBody UserDTO.SettingsUpdateRequest request) {
        Long userId = getCurrentUserId();
        userService.updateSettings(userId, request);
        return Result.success();
    }

    private Long getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getDetails() instanceof Long) {
            return (Long) auth.getDetails();
        }
        throw new BusinessException(401, "未登录或登录已过期");
    }
}
