package com.metric.platform.core.permission.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.permission.dto.DataPermissionDTO;
import com.metric.platform.core.permission.service.DataPermissionService;
import com.metric.platform.core.permission.service.PermissionSyncService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequireRole;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import jakarta.validation.Valid;

@Tag(name = "数据权限管理")
@RestController
@RequestMapping("/data-permissions")
@RequiredArgsConstructor
public class DataPermissionController {

    private final DataPermissionService dataPermissionService;
    private final PermissionSyncService permissionSyncService;

    @RequireRole("admin")
    @Operation(summary = "按类型查询数据权限策略")
    @GetMapping
    public Result<List<DataPermissionDTO>> list(@RequestParam(required = false, name = "type") String type) {
        return Result.success(dataPermissionService.listByType(type));
    }

    @RequireRole("admin")
    @AuditLog(action = "CREATE_DATA_PERMISSION", module = "permission", description = "创建数据权限策略")
    @Operation(summary = "创建数据权限策略")
    @PostMapping
    public Result<Void> create(@Valid @RequestBody DataPermissionDTO.CreateRequest request) {
        dataPermissionService.create(request);
        return Result.success();
    }

    @RequireRole("admin")
    @AuditLog(action = "UPDATE_DATA_PERMISSION", module = "permission", description = "更新数据权限策略")
    @Operation(summary = "更新数据权限策略")
    @PutMapping("/{id}")
    public Result<Void> update(@PathVariable Long id, @Valid @RequestBody DataPermissionDTO.UpdateRequest request) {
        dataPermissionService.update(id, request);
        return Result.success();
    }

    @RequireRole("admin")
    @AuditLog(action = "DELETE_DATA_PERMISSION", module = "permission", description = "删除数据权限策略")
    @Operation(summary = "删除数据权限策略")
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        dataPermissionService.delete(id);
        return Result.success();
    }

    @RequireRole("admin")
    @AuditLog(action = "SYNC_DATA_PERMISSION", module = "permission", description = "同步权限策略到SuperSonic")
    @Operation(summary = "同步权限策略到SuperSonic")
    @PostMapping("/sync")
    public Result<Integer> syncToSuperSonic() {
        return Result.success(permissionSyncService.syncAllActivePermissions());
    }
}
