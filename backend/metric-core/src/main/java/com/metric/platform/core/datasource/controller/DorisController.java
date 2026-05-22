package com.metric.platform.core.datasource.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.datasource.dto.DorisDTO;
import com.metric.platform.core.datasource.service.DorisService;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "Doris OLAP服务")
@RestController
@RequestMapping("/datasource/doris")
@RequiredArgsConstructor
public class DorisController {

    private final DorisService dorisService;

    @RequirePermission("metric:read")
    @Operation(summary = "列出Doris表")
    @GetMapping("/{dataSourceId}/tables")
    public Result<List<DorisDTO.TableInfo>> listTables(@PathVariable Long dataSourceId) {
        return Result.success(dorisService.listTables(dataSourceId));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "获取表详情")
    @GetMapping("/{dataSourceId}/table/{tableName}")
    public Result<DorisDTO.TableInfo> getTableInfo(@PathVariable Long dataSourceId,
                                                    @PathVariable String tableName) {
        return Result.success(dorisService.getTableInfo(dataSourceId, tableName));
    }

    @Operation(summary = "创建指标表")
    @PostMapping("/{dataSourceId}/create-table")
    @RequirePermission("metric:write")
    public Result<Void> createMetricTable(@PathVariable Long dataSourceId,
                                           @RequestBody @jakarta.validation.Valid DorisDTO.CreateTableRequest request) {
        dorisService.createMetricTable(dataSourceId, request);
        return Result.success();
    }

    @Operation(summary = "Stream Load导入")
    @PostMapping("/{dataSourceId}/stream-load")
    @RequirePermission("metric:write")
    public Result<Integer> streamLoad(@PathVariable Long dataSourceId,
                                    @RequestBody @jakarta.validation.Valid DorisDTO.StreamLoadRequest request) {
        int loadedRows = dorisService.streamLoad(dataSourceId, request.getTableName(), request.getCsvData(), null);
        return Result.success(loadedRows);
    }

    @RequirePermission("metric:read")
    @Operation(summary = "查询统计")
    @GetMapping("/{dataSourceId}/query-stats")
    public Result<DorisDTO.QueryStats> getQueryStats(@PathVariable Long dataSourceId) {
        return Result.success(dorisService.getQueryStats(dataSourceId));
    }
}
