package com.metric.platform.core.schedule.controller;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.schedule.dto.ScheduleDTO;
import com.metric.platform.core.schedule.service.ScheduleService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

@Tag(name = "调度管理")
@RestController
@RequestMapping("/schedule")
@RequiredArgsConstructor
public class ScheduleController {

    private final ScheduleService scheduleService;

    @Operation(summary = "调度任务列表")
    @GetMapping("/tasks")
    public Result<PageResult<ScheduleDTO.ScheduleTaskDTO>> listTasks(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return Result.success(scheduleService.listTasks(page, size));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "任务详情")
    @GetMapping("/tasks/{id}")
    public Result<ScheduleDTO.ScheduleTaskDTO> get(@PathVariable Long id) {
        return Result.success(scheduleService.getById(id));
    }

    @Operation(summary = "创建调度任务")
    @PostMapping("/tasks")
    @RequirePermission("metric:write")
    @AuditLog(action = "CREATE_SCHEDULE", module = "schedule", description = "创建调度任务")
    public Result<Void> create(@RequestBody @Valid ScheduleDTO.CreateRequest request) {
        scheduleService.create(request);
        return Result.success();
    }

    @Operation(summary = "更新调度任务")
    @PutMapping("/tasks/{id}")
    @RequirePermission("metric:write")
    @AuditLog(action = "UPDATE_SCHEDULE", module = "schedule", description = "更新调度任务")
    public Result<Void> update(@PathVariable Long id, @Valid @RequestBody ScheduleDTO.UpdateRequest request) {
        scheduleService.update(id, request);
        return Result.success();
    }

    @Operation(summary = "删除调度任务")
    @DeleteMapping("/tasks/{id}")
    @RequirePermission("metric:delete")
    @AuditLog(action = "DELETE_SCHEDULE", module = "schedule", description = "删除调度任务")
    public Result<Void> delete(@PathVariable Long id) {
        scheduleService.delete(id);
        return Result.success();
    }

    @Operation(summary = "启动任务")
    @PutMapping("/tasks/{id}/start")
    @RequirePermission("metric:write")
    @AuditLog(action = "START_SCHEDULE", module = "schedule", description = "启动调度任务")
    public Result<Void> start(@PathVariable Long id) {
        scheduleService.start(id);
        return Result.success();
    }

    @Operation(summary = "停止任务")
    @PutMapping("/tasks/{id}/stop")
    @RequirePermission("metric:write")
    @AuditLog(action = "STOP_SCHEDULE", module = "schedule", description = "停止调度任务")
    public Result<Void> stop(@PathVariable Long id) {
        scheduleService.stop(id);
        return Result.success();
    }

    @RequirePermission("schedule:read")
    @Operation(summary = "执行日志")
    @GetMapping("/tasks/{id}/logs")
    public Result<PageResult<ScheduleDTO.ScheduleLogDTO>> listLogs(
            @PathVariable Long id,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return Result.success(scheduleService.listLogs(id, page, size));
    }

    @RequirePermission("schedule:read")
    @Operation(summary = "CRON表达式校验")
    @PostMapping("/cron/validate")
    public Result<ScheduleDTO.CronValidationResult> validateCron(@RequestParam String cronExpression) {
        return Result.success(scheduleService.validateCronExpression(cronExpression));
    }

    @Operation(summary = "获取任务依赖")
    @GetMapping("/tasks/{id}/dependencies")
    public Result<java.util.List<ScheduleDTO.ScheduleTaskDTO>> getDependencies(@PathVariable Long id) {
        return Result.success(scheduleService.getDependencyTasks(id));
    }

    @Operation(summary = "执行任务(含依赖)")
    @PostMapping("/tasks/{id}/execute-with-deps")
    @RequirePermission("metric:write")
    @AuditLog(action = "EXECUTE_WITH_DEPS", module = "schedule", description = "执行任务及其依赖")
    public Result<Void> executeWithDependencies(@PathVariable Long id) {
        scheduleService.executeWithDependencies(id);
        return Result.success();
    }

    @RequirePermission("schedule:read")
    @Operation(summary = "调度统计")
    @GetMapping("/statistics")
    public Result<java.util.Map<String, Object>> getStatistics() {
        return Result.success(scheduleService.getTaskStatistics());
    }
}
