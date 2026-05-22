package com.metric.platform.core.metric.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.metric.dto.DimensionDTO;
import com.metric.platform.core.metric.service.DimensionService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "维度管理")
@RestController
@RequestMapping("/dimensions")
@RequiredArgsConstructor
public class DimensionController {

    private final DimensionService dimensionService;

    @RequirePermission("metric:read")
    @Operation(summary = "维度树形列表")
    @GetMapping("/tree")
    public Result<List<DimensionDTO>> tree() {
        return Result.success(dimensionService.listTree());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "维度平铺列表")
    @GetMapping
    public Result<List<DimensionDTO>> list() {
        return Result.success(dimensionService.listAll());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "维度详情")
    @GetMapping("/{id}")
    public Result<DimensionDTO> get(@PathVariable Long id) {
        return Result.success(dimensionService.getById(id));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "create", module = "dimension")
    @Operation(summary = "创建维度")
    @PostMapping
    public Result<Void> create(@RequestBody DimensionDTO.CreateRequest request) {
        dimensionService.create(request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "update", module = "dimension")
    @Operation(summary = "更新维度")
    @PutMapping("/{id}")
    public Result<Void> update(@PathVariable Long id, @Valid @RequestBody DimensionDTO.UpdateRequest request) {
        dimensionService.update(id, request);
        return Result.success();
    }

    @RequirePermission("metric:delete")
    @AuditLog(action = "delete", module = "dimension")
    @Operation(summary = "删除维度")
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        dimensionService.delete(id);
        return Result.success();
    }
}
