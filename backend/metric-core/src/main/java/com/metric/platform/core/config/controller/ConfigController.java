package com.metric.platform.core.config.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.config.dto.ConfigDTO;
import com.metric.platform.core.config.service.ConfigService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequireRole;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import jakarta.validation.Valid;

@Tag(name = "系统配置管理")
@RestController
@RequestMapping("/system/config")
@RequiredArgsConstructor
public class ConfigController {

    private final ConfigService configService;

    @RequireRole("admin")
    @Operation(summary = "按分类查询配置")
    @GetMapping
    public Result<List<ConfigDTO>> list(@RequestParam(required = false) String category) {
        return Result.success(configService.listByCategory(category));
    }

    @RequireRole("admin")
    @Operation(summary = "查询所有配置(按分类分组)")
    @GetMapping("/grouped")
    public Result<List<ConfigDTO.CategoryConfigs>> listAllGrouped() {
        return Result.success(configService.listAllGrouped());
    }

    @RequireRole("admin")
    @Operation(summary = "按key查询配置")
    @GetMapping("/{key}")
    public Result<ConfigDTO> getByKey(@PathVariable String key) {
        return Result.success(configService.getByKey(key));
    }

    @Operation(summary = "更新单个配置")
    @PutMapping("/{key}")
    @RequireRole("admin")
    @AuditLog(action = "update", module = "config")
    public Result<Void> update(@PathVariable String key, @RequestBody ConfigDTO.UpdateRequest request) {
        configService.update(key, request);
        return Result.success();
    }

    @Operation(summary = "批量更新配置")
    @PutMapping("/batch")
    @RequireRole("admin")
    @AuditLog(action = "batchUpdate", module = "config")
    public Result<Void> batchUpdate(@Valid @RequestBody ConfigDTO.BatchUpdateRequest request) {
        configService.batchUpdate(request);
        return Result.success();
    }
}
