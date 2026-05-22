package com.metric.platform.core.ai.controller;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.ai.dto.ModelDTO;
import com.metric.platform.core.ai.service.ModelRegistryService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "模型注册管理")
@RestController
@RequestMapping("/ai/model")
@RequiredArgsConstructor
public class ModelRegistryController {

    private final ModelRegistryService modelRegistryService;

    @RequirePermission("metric:read")
    @Operation(summary = "模型列表")
    @GetMapping("/list")
    public Result<PageResult<ModelDTO>> listModels(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return Result.success(modelRegistryService.listModels(page, size));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "模型详情")
    @GetMapping("/{id}")
    public Result<ModelDTO> getById(@PathVariable Long id) {
        return Result.success(modelRegistryService.getById(id));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "register", module = "ai_model")
    @Operation(summary = "注册模型")
    @PostMapping
    public Result<Void> register(@Valid @RequestBody ModelDTO.CreateRequest request) {
        modelRegistryService.register(request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "update", module = "ai_model")
    @Operation(summary = "更新模型")
    @PutMapping("/{id}")
    public Result<Void> update(@PathVariable Long id, @Valid @RequestBody ModelDTO.UpdateRequest request) {
        modelRegistryService.update(id, request);
        return Result.success();
    }

    @RequirePermission("metric:delete")
    @AuditLog(action = "delete", module = "ai_model")
    @Operation(summary = "删除模型")
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        modelRegistryService.delete(id);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "bindMetric", module = "ai_model")
    @Operation(summary = "绑定指标")
    @PostMapping("/{id}/bind-metric")
    public Result<Void> bindMetric(
            @PathVariable Long id,
            @Valid @RequestBody ModelDTO.BindMetricRequest request) {
        modelRegistryService.bindMetric(id, request.getMetricId(), request.getBindingType());
        return Result.success();
    }

    @RequirePermission("metric:delete")
    @AuditLog(action = "unbindMetric", module = "ai_model")
    @Operation(summary = "解绑指标")
    @DeleteMapping("/{id}/bind-metric/{metricId}")
    public Result<Void> unbindMetric(
            @PathVariable Long id,
            @PathVariable Long metricId) {
        modelRegistryService.unbindMetric(id, metricId);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "获取指标绑定列表")
    @GetMapping("/{id}/bindings")
    public Result<List<Map<String, Object>>> getMetricBindings(@PathVariable Long id) {
        return Result.success(modelRegistryService.getMetricBindings(id));
    }
}
