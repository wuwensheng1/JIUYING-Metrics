package com.metric.platform.core.metric.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.metric.dto.TagDTO;
import com.metric.platform.core.metric.service.TagService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "标签管理")
@RestController
@RequestMapping("/tags")
@RequiredArgsConstructor
public class TagController {

    private final TagService tagService;

    @RequirePermission("metric:read")
    @Operation(summary = "标签列表")
    @GetMapping
    public Result<List<TagDTO>> list() {
        return Result.success(tagService.listAll());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "标签详情")
    @GetMapping("/{id}")
    public Result<TagDTO> get(@PathVariable Long id) {
        return Result.success(tagService.getById(id));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "create", module = "tag")
    @Operation(summary = "创建标签")
    @PostMapping
    public Result<Void> create(@RequestBody TagDTO.CreateRequest request) {
        tagService.create(request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "update", module = "tag")
    @Operation(summary = "更新标签")
    @PutMapping("/{id}")
    public Result<Void> update(@PathVariable Long id, @Valid @RequestBody TagDTO.UpdateRequest request) {
        tagService.update(id, request);
        return Result.success();
    }

    @RequirePermission("metric:delete")
    @AuditLog(action = "delete", module = "tag")
    @Operation(summary = "删除标签")
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        tagService.delete(id);
        return Result.success();
    }
}
