package com.metric.platform.core.system.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequireRole;
import com.metric.platform.core.system.service.UserMappingService;
import com.metric.platform.infra.persistence.entity.UserMapping;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "用户映射管理")
@RestController
@RequestMapping("/user-mapping")
@RequiredArgsConstructor
public class UserMappingController {

    private final UserMappingService userMappingService;

    @RequireRole("admin")
    @Operation(summary = "查询所有用户映射")
    @GetMapping("/list")
    public Result<List<UserMapping>> listAll() {
        return Result.success(userMappingService.listAll());
    }

    @RequireRole("admin")
    @AuditLog(action = "SYNC_USER_TO_SS", module = "system", description = "同步用户到SuperSonic")
    @Operation(summary = "同步单个用户到SuperSonic")
    @PostMapping("/sync/{userId}")
    public Result<UserMapping> syncUser(@PathVariable Long userId) {
        return Result.success(userMappingService.syncUserToSuperSonic(userId));
    }

    @RequireRole("admin")
    @AuditLog(action = "SYNC_ALL_USERS_TO_SS", module = "system", description = "同步所有用户到SuperSonic")
    @Operation(summary = "同步所有用户到SuperSonic")
    @PostMapping("/sync-all")
    public Result<Void> syncAll() {
        userMappingService.syncAllUsersToSuperSonic();
        return Result.success();
    }

    @RequireRole("admin")
    @Operation(summary = "查询用户映射详情")
    @GetMapping("/{userId}")
    public Result<UserMapping> getByUserId(@PathVariable Long userId) {
        return Result.success(userMappingService.getByLocalUserId(userId));
    }
}
