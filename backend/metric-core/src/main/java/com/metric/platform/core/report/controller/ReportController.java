package com.metric.platform.core.report.controller;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.report.dto.ReportDTO;
import com.metric.platform.core.report.service.ReportService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import com.metric.platform.core.security.annotation.RequireRole;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Tag(name = "报告管理")
@RestController
@RequestMapping("/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @RequirePermission("metric:read")
    @Operation(summary = "报告列表(分页)")
    @GetMapping
    public Result<PageResult<ReportDTO>> list(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return Result.success(reportService.list(page, size));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "报告详情")
    @GetMapping("/{id}")
    public Result<ReportDTO> get(@PathVariable Long id) {
        return Result.success(reportService.getById(id));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "CREATE_REPORT", module = "report", description = "创建报告")
    @Operation(summary = "创建报告")
    @PostMapping
    public Result<Void> create(@RequestBody ReportDTO.CreateRequest request) {
        reportService.create(request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "UPDATE_REPORT", module = "report", description = "更新报告")
    @Operation(summary = "更新报告")
    @PutMapping("/{id}")
    public Result<Void> update(@PathVariable Long id, @Valid @RequestBody ReportDTO.UpdateRequest request) {
        reportService.update(id, request);
        return Result.success();
    }

    @RequirePermission("metric:delete")
    @AuditLog(action = "DELETE_REPORT", module = "report", description = "删除报告")
    @Operation(summary = "删除报告")
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        reportService.delete(id);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "GENERATE_REPORT", module = "report", description = "生成报告")
    @Operation(summary = "生成报告")
    @PostMapping("/{id}/generate")
    public Result<Void> generate(@PathVariable Long id) {
        reportService.generate(id);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "报告模板列表")
    @GetMapping("/templates")
    public Result<List<Map<String, Object>>> listTemplates() {
        List<Map<String, Object>> templates = new ArrayList<>();
        String[][] templateData = {
                {"daily_sales", "日报模板-销售", "每日销售数据汇总报告", "4", "daily"},
                {"weekly_sales", "周报模板-销售", "每周销售趋势分析报告", "6", "weekly"},
                {"monthly_ops", "月报模板-运营", "月度运营指标综合报告", "8", "monthly"},
                {"quality_check", "质量检测报告模板", "指标质量检测结果汇总", "3", "custom"},
        };
        for (String[] t : templateData) {
            Map<String, Object> item = new HashMap<>();
            item.put("id", t[0]);
            item.put("name", t[1]);
            item.put("description", t[2]);
            item.put("metricCount", Integer.parseInt(t[3]));
            item.put("type", t[4]);
            templates.add(item);
        }
        return Result.success(templates);
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "SEND_REPORT", module = "report", description = "发送报告")
    @Operation(summary = "发送报告")
    @PostMapping("/{id}/send")
    public Result<Void> send(@PathVariable Long id) {
        reportService.send(id);
        return Result.success();
    }
}
