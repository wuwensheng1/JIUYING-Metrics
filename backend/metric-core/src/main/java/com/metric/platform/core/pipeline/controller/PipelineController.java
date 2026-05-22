package com.metric.platform.core.pipeline.controller;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.pipeline.dto.PipelineDTO;
import com.metric.platform.core.pipeline.service.PipelineService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@Tag(name = "数据管道")
@Slf4j
@RestController
@RequestMapping("/pipeline")
@RequiredArgsConstructor
public class PipelineController {

    private final PipelineService pipelineService;

    @Value("${pipeline.callback.rate-limit-ms:5000}")
    private long callbackRateLimitMs;

    private final ConcurrentHashMap<Long, AtomicLong> callbackLastCall = new ConcurrentHashMap<>();

    @RequirePermission("metric:read")
    @Operation(summary = "管道列表")
    @GetMapping
    public Result<PageResult<PipelineDTO.PipelineDefinition>> list(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return Result.success(pipelineService.listPipelines(page, size));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "管道详情")
    @GetMapping("/{id}")
    public Result<PipelineDTO.PipelineDefinition> getById(@PathVariable Long id) {
        return Result.success(pipelineService.getById(id));
    }

    @Operation(summary = "创建管道")
    @PostMapping
    @RequirePermission("metric:write")
    @AuditLog(action = "CREATE_PIPELINE", module = "pipeline", description = "创建数据管道")
    public Result<PipelineDTO.PipelineDefinition> create(
            @RequestBody @jakarta.validation.Valid PipelineDTO.CreatePipelineRequest request) {
        return Result.success(pipelineService.create(request));
    }

    @Operation(summary = "删除管道")
    @DeleteMapping("/{id}")
    @RequirePermission("metric:delete")
    @AuditLog(action = "DELETE_PIPELINE", module = "pipeline", description = "删除数据管道")
    public Result<Void> delete(@PathVariable Long id) {
        pipelineService.delete(id);
        return Result.success();
    }

    @Operation(summary = "启动管道调度")
    @PostMapping("/{id}/start")
    @RequirePermission("metric:write")
    @AuditLog(action = "START_PIPELINE", module = "pipeline", description = "启动管道调度")
    public Result<PipelineDTO.PipelineDefinition> start(@PathVariable Long id) {
        return Result.success(pipelineService.startPipeline(id));
    }

    @Operation(summary = "停止管道调度")
    @PostMapping("/{id}/stop")
    @RequirePermission("metric:write")
    @AuditLog(action = "STOP_PIPELINE", module = "pipeline", description = "停止管道调度")
    public Result<PipelineDTO.PipelineDefinition> stop(@PathVariable Long id) {
        return Result.success(pipelineService.stopPipeline(id));
    }

    @Operation(summary = "执行管道(本地)")
    @PostMapping("/{id}/execute")
    @RequirePermission("metric:write")
    @AuditLog(action = "EXECUTE_PIPELINE", module = "pipeline", description = "执行数据管道")
    public Result<PipelineDTO.PipelineExecutionResult> execute(@PathVariable Long id) {
        return Result.success(pipelineService.executePipeline(id));
    }

    @Operation(summary = "DS回调执行管道", hidden = true)
    @PostMapping("/{id}/callback")
    public Result<PipelineDTO.PipelineExecutionResult> callback(
            @PathVariable Long id,
            @RequestHeader(value = "X-Callback-Secret", required = true) String callbackSecret) {
        long now = System.currentTimeMillis();
        callbackLastCall.entrySet().removeIf(e -> now - e.getValue().get() > callbackRateLimitMs * 2);
        AtomicLong lastCall = callbackLastCall.computeIfAbsent(id, k -> new AtomicLong(0));
        long last = lastCall.get();
        if (now - last < callbackRateLimitMs) {
            log.warn("Callback rate limited for pipeline {}", id);
            return Result.error(429, "请求过于频繁");
        }
        lastCall.set(now);
        return Result.success(pipelineService.executePipelineByCallback(id, callbackSecret));
    }

    @Operation(summary = "执行管道(含DS同步)")
    @PostMapping("/{id}/execute-full")
    @RequirePermission("metric:write")
    @AuditLog(action = "EXECUTE_PIPELINE_FULL", module = "pipeline", description = "完整执行数据管道")
    public Result<PipelineDTO.PipelineExecutionResult> executeFull(
            @PathVariable Long id,
            @RequestParam(defaultValue = "true") boolean syncToDS) {
        return Result.success(pipelineService.executeFullPipeline(id, syncToDS));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "指标计算查询")
    @GetMapping("/metrics")
    public Result<List<PipelineDTO.MetricCalculationResult>> calculateMetrics(
            @RequestParam Long dataSourceId,
            @RequestParam(required = false) String metricCode,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return Result.success(pipelineService.calculateMetrics(dataSourceId, metricCode, startDate, endDate));
    }

    @Operation(summary = "端到端测试")
    @PostMapping("/e2e-test")
    @RequirePermission("metric:write")
    @AuditLog(action = "E2E_TEST", module = "pipeline", description = "端到端管道测试")
    @org.springframework.context.annotation.Profile("!prod")
    public Result<PipelineDTO.E2ETestResult> runE2ETest() {
        return Result.success(pipelineService.runE2ETest());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "管道执行历史")
    @GetMapping("/{id}/logs")
    public Result<List<PipelineDTO.ExecutionLog>> listExecutionLogs(@PathVariable Long id) {
        return Result.success(pipelineService.listExecutionLogs(id));
    }
}
