package com.metric.platform.core.system.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.infra.persistence.entity.SysPermission;
import com.metric.platform.core.system.service.PermissionService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequireRole;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import jakarta.validation.Valid;

@Tag(name = "权限管理")
@RestController
@RequestMapping("/system/permissions")
@RequiredArgsConstructor
public class PermissionController {

    private final PermissionService permissionService;

    @RequireRole("admin")
    @Operation(summary = "权限列表")
    @GetMapping
    public Result<List<SysPermission>> list(@RequestParam(required = false) String module) {
        return Result.success(permissionService.listByModule(module));
    }

    @RequireRole("admin")
    @AuditLog(action = "CREATE_PERMISSION", module = "system", description = "创建权限")
    @Operation(summary = "创建权限")
    @PostMapping
    public Result<Void> create(@Valid @RequestBody SysPermission permission) {
        permissionService.create(permission);
        return Result.success();
    }

    @RequireRole("admin")
    @AuditLog(action = "DELETE_PERMISSION", module = "system", description = "删除权限")
    @Operation(summary = "删除权限")
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        permissionService.delete(id);
        return Result.success();
    }
}
