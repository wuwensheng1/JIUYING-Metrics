package com.metric.platform.core.model.controller;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.model.dto.ModelDTO;
import com.metric.platform.core.model.service.ModelService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

@Tag(name = "模型管理")
@RestController
@RequestMapping("/models")
@RequiredArgsConstructor
public class ModelController {

    private final ModelService modelService;

    @RequirePermission("metric:read")
    @Operation(summary = "模型列表")
    @GetMapping
    public Result<PageResult<ModelDTO>> list(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return Result.success(modelService.listModels(status, page, size));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "模型详情")
    @GetMapping("/{id}")
    public Result<ModelDTO> get(@PathVariable Long id) {
        return Result.success(modelService.getById(id));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "CREATE_MODEL", module = "model", description = "创建模型")
    @Operation(summary = "创建模型")
    @PostMapping
    public Result<Void> create(@Valid @RequestBody ModelDTO.CreateRequest request) {
        modelService.create(request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "UPDATE_MODEL", module = "model", description = "更新模型")
    @Operation(summary = "更新模型")
    @PutMapping("/{id}")
    public Result<Void> update(@PathVariable Long id, @Valid @RequestBody ModelDTO.UpdateRequest request) {
        modelService.update(id, request);
        return Result.success();
    }

    @RequirePermission("metric:delete")
    @AuditLog(action = "DELETE_MODEL", module = "model", description = "删除模型")
    @Operation(summary = "删除模型")
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        modelService.delete(id);
        return Result.success();
    }
}
