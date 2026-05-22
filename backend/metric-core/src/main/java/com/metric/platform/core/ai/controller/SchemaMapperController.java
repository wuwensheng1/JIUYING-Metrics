package com.metric.platform.core.ai.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.ai.service.SchemaMapperService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "Schema映射管理")
@RestController
@RequestMapping("/schema-mapper")
@RequiredArgsConstructor
public class SchemaMapperController {

    private final SchemaMapperService schemaMapperService;

    @RequirePermission("metric:read")
    @Operation(summary = "查询术语映射")
    @GetMapping("/mappings")
    public Result<List<Map<String, Object>>> getMappings() {
        return Result.success(schemaMapperService.getMetricTermMappings());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "映射单个术语")
    @GetMapping("/map")
    public Result<Map<String, Object>> mapTerm(@RequestParam String term) {
        return Result.success(schemaMapperService.mapMetricTerm(term));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "rewrite", module = "schema_mapper")
    @Operation(summary = "改写查询")
    @PostMapping("/rewrite")
    public Result<Map<String, Object>> rewriteQuery(@RequestBody Map<String, String> request) {
        String original = request.get("query");
        return Result.success(schemaMapperService.rewriteQueryWithDetails(original));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "addMapping", module = "schema_mapper")
    @Operation(summary = "添加术语映射")
    @PostMapping("/mappings")
    public Result<Void> addMapping(@Valid @RequestBody Map<String, String> request) {
        schemaMapperService.addMetricTermMapping(
                request.get("term"), request.get("standardTerm"), request.get("category"));
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "updateMapping", module = "schema_mapper")
    @Operation(summary = "更新术语映射")
    @PutMapping("/mappings/{id}")
    public Result<Void> updateMapping(@PathVariable String id, @Valid @RequestBody Map<String, String> request) {
        schemaMapperService.updateMetricTermMapping(
                request.getOrDefault("term", id), request.get("standardTerm"), request.get("category"));
        return Result.success();
    }

    @RequirePermission("metric:delete")
    @AuditLog(action = "deleteMapping", module = "schema_mapper")
    @Operation(summary = "删除术语映射")
    @DeleteMapping("/mappings/{id}")
    public Result<Void> deleteMapping(@PathVariable String id) {
        schemaMapperService.deleteMetricTermMapping(id);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "refresh", module = "schema_mapper")
    @Operation(summary = "刷新映射缓存")
    @PostMapping("/refresh")
    public Result<Void> refresh() {
        schemaMapperService.refreshMappings();
        return Result.success();
    }
}
