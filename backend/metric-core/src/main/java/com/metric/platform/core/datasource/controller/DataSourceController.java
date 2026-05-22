package com.metric.platform.core.datasource.controller;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.datasource.dto.DataSourceDTO;
import com.metric.platform.core.datasource.service.DataSourceService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import com.metric.platform.core.security.annotation.RequireRole;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "数据源管理")
@RestController
@RequestMapping("/datasources")
@RequiredArgsConstructor
public class DataSourceController {

    private final DataSourceService dataSourceService;

    @RequirePermission("datasource:read")
    @Operation(summary = "数据源列表(分页)")
    @GetMapping
    public Result<PageResult<DataSourceDTO>> list(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String keyword) {
        return Result.success(dataSourceService.list(page, size, keyword));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "数据源列表(全部,下拉选择)")
    @GetMapping("/all")
    public Result<List<DataSourceDTO>> listAll() {
        return Result.success(dataSourceService.listAll());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "数据源详情")
    @GetMapping("/{id}")
    public Result<DataSourceDTO> get(@PathVariable Long id) {
        return Result.success(dataSourceService.getById(id));
    }

    @RequireRole("admin")
    @AuditLog(action = "CREATE_DATASOURCE", module = "datasource", description = "创建数据源")
    @Operation(summary = "创建数据源")
    @PostMapping
    public Result<Void> create(@Valid @RequestBody DataSourceDTO.CreateRequest request) {
        dataSourceService.create(request);
        return Result.success();
    }

    @RequireRole("admin")
    @AuditLog(action = "UPDATE_DATASOURCE", module = "datasource", description = "更新数据源")
    @Operation(summary = "更新数据源")
    @PutMapping("/{id}")
    public Result<Void> update(@PathVariable Long id, @Valid @RequestBody DataSourceDTO.UpdateRequest request) {
        dataSourceService.update(id, request);
        return Result.success();
    }

    @RequireRole("admin")
    @AuditLog(action = "DELETE_DATASOURCE", module = "datasource", description = "删除数据源")
    @Operation(summary = "删除数据源")
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        dataSourceService.delete(id);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "testConnection", module = "datasource")
    @Operation(summary = "测试数据源连接")
    @PostMapping("/{id}/test")
    public Result<DataSourceDTO.TestResult> testConnection(@PathVariable Long id) {
        return Result.success(dataSourceService.testConnection(id));
    }
}
