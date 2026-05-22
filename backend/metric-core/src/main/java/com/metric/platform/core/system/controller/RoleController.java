package com.metric.platform.core.system.controller;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.system.dto.RoleDTO;
import com.metric.platform.core.system.service.RoleService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequireRole;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "角色管理")
@RestController
@RequestMapping("/system/roles")
@RequiredArgsConstructor
public class RoleController {

    private final RoleService roleService;

    @RequireRole("admin")
    @Operation(summary = "角色列表(分页)")
    @GetMapping
    public Result<PageResult<RoleDTO>> list(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String keyword) {
        return Result.success(roleService.listRoles(page, size, keyword));
    }

    @RequireRole("admin")
    @Operation(summary = "所有角色(不分页)")
    @GetMapping("/all")
    public Result<List<RoleDTO>> listAll() {
        return Result.success(roleService.listAllRoles());
    }

    @RequireRole("admin")
    @Operation(summary = "角色详情")
    @GetMapping("/{id}")
    public Result<RoleDTO> get(@PathVariable Long id) {
        return Result.success(roleService.getRoleById(id));
    }

    @RequireRole("admin")
    @AuditLog(action = "CREATE_ROLE", module = "system", description = "创建角色")
    @Operation(summary = "创建角色")
    @PostMapping
    public Result<Void> create(@RequestBody RoleDTO.CreateRequest request) {
        roleService.createRole(request);
        return Result.success();
    }

    @RequireRole("admin")
    @AuditLog(action = "UPDATE_ROLE", module = "system", description = "更新角色")
    @Operation(summary = "更新角色")
    @PutMapping("/{id}")
    public Result<Void> update(@PathVariable Long id, @Valid @RequestBody RoleDTO.UpdateRequest request) {
        roleService.updateRole(id, request);
        return Result.success();
    }

    @RequireRole("admin")
    @AuditLog(action = "DELETE_ROLE", module = "system", description = "删除角色")
    @Operation(summary = "删除角色")
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        roleService.deleteRole(id);
        return Result.success();
    }

    @RequireRole("admin")
    @AuditLog(action = "UPDATE_ROLE_PERMISSIONS", module = "system", description = "更新角色权限配置")
    @Operation(summary = "更新角色权限配置")
    @PutMapping("/{id}/permissions")
    public Result<Void> updatePermissions(@PathVariable Long id, @Valid @RequestBody Map<String, List<Long>> body) {
        List<Long> permissionIds = body.get("permissionIds");
        roleService.updateRolePermissions(id, permissionIds);
        return Result.success();
    }
}
