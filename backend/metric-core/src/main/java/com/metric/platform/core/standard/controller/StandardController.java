package com.metric.platform.core.standard.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.standard.dto.StandardDTO;
import com.metric.platform.core.standard.service.StandardService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import jakarta.validation.Valid;

@Tag(name = "标准规则管理")
@RestController
@RequestMapping("/standards")
@RequiredArgsConstructor
public class StandardController {

    private final StandardService standardService;

    @RequirePermission("metric:read")
    @Operation(summary = "按类型查询标准规则")
    @GetMapping
    public Result<List<StandardDTO>> list(@RequestParam(required = false) String type) {
        return Result.success(standardService.listByType(type));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "CREATE_STANDARD", module = "standard", description = "创建标准")
    @Operation(summary = "创建标准")
    @PostMapping
    public Result<Void> create(@Valid @RequestBody StandardDTO.CreateRequest request) {
        standardService.create(request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "UPDATE_STANDARD", module = "standard", description = "更新标准")
    @Operation(summary = "更新标准")
    @PutMapping("/{id}")
    public Result<Void> update(@PathVariable Long id, @Valid @RequestBody StandardDTO.UpdateRequest request) {
        standardService.update(id, request);
        return Result.success();
    }

    @RequirePermission("metric:delete")
    @AuditLog(action = "DELETE_STANDARD", module = "standard", description = "删除标准")
    @Operation(summary = "删除标准")
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        standardService.delete(id);
        return Result.success();
    }
}
