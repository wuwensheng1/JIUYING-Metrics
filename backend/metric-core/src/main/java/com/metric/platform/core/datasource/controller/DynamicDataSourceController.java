package com.metric.platform.core.datasource.controller;

import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.datasource.dto.DataSourceDTO;
import com.metric.platform.core.datasource.service.DynamicDataSourceService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import com.metric.platform.core.security.annotation.RequireRole;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import jakarta.validation.Valid;

@Tag(name = "动态数据源管理")
@RestController
@RequestMapping("/datasource")
@RequiredArgsConstructor
public class DynamicDataSourceController {

    private final DynamicDataSourceService dynamicDataSourceService;

    @RequirePermission("metric:read")
    @Operation(summary = "查询数据源列表")
    @GetMapping("/list")
    public Result<List<Map<String, Object>>> list() {
        return Result.success(dynamicDataSourceService.listDataSources());
    }

    @Operation(summary = "注册数据源")
    @PostMapping("/register")
    @RequireRole("admin")
    @AuditLog(action = "register", module = "datasource")
    public Result<Void> register(@Valid @RequestBody DataSourceDTO.CreateRequest request) {
        dynamicDataSourceService.registerDataSource(request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "testConnection", module = "datasource")
    @Operation(summary = "测试数据源连接")
    @PostMapping("/test")
    public Result<Map<String, Object>> testConnection(@Valid @RequestBody DataSourceDTO.CreateRequest request) {
        boolean ok = dynamicDataSourceService.testConnection(request);
        return Result.success(Map.of("success", ok, "message", ok ? "连接成功" : "连接失败"));
    }

    @Operation(summary = "删除数据源")
    @DeleteMapping("/{code}")
    @RequireRole("admin")
    @AuditLog(action = "remove", module = "datasource")
    public Result<Void> remove(@PathVariable String code) {
        dynamicDataSourceService.removeDataSource(code);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "查询数据源状态")
    @GetMapping("/status/{code}")
    public Result<Map<String, Object>> status(@PathVariable String code) {
        return Result.success(dynamicDataSourceService.getDataSourceStatus(code));
    }

    @Operation(summary = "在指定数据源上执行SQL(只读)")
    @PostMapping("/query")
    @RequireRole("admin")
    public Result<List<Map<String, Object>>> query(@Valid @RequestBody Map<String, String> request) {
        String dataSourceCode = request.get("dataSourceCode");
        String sql = request.get("sql");
        if (sql == null || sql.trim().isEmpty()) {
            throw new BusinessException("SQL不能为空");
        }
        String normalizedSql = sql.trim().toUpperCase();
        if (normalizedSql.startsWith("INSERT") || normalizedSql.startsWith("UPDATE")
                || normalizedSql.startsWith("DELETE") || normalizedSql.startsWith("DROP")
                || normalizedSql.startsWith("ALTER") || normalizedSql.startsWith("CREATE")
                || normalizedSql.startsWith("TRUNCATE")) {
            throw new BusinessException("只允许执行SELECT查询");
        }
        return Result.success(dynamicDataSourceService.query(dataSourceCode, sql));
    }
}
