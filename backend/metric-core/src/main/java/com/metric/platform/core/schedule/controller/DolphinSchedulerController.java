package com.metric.platform.core.schedule.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.schedule.dto.DolphinSchedulerDTO;
import com.metric.platform.core.schedule.service.DolphinSchedulerService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "DolphinScheduler集成")
@RestController
@RequestMapping("/schedule/dolphin")
@RequiredArgsConstructor
public class DolphinSchedulerController {

    private final DolphinSchedulerService dolphinSchedulerService;

    @RequirePermission("metric:read")
    @Operation(summary = "检查DS可用性")
    @GetMapping("/available")
    public Result<Boolean> isAvailable() {
        return Result.success(dolphinSchedulerService.isAvailable());
    }

    @RequirePermission("metric:read")
    @Operation(summary = "项目列表")
    @GetMapping("/projects")
    public Result<List<DolphinSchedulerDTO.ProjectInfo>> listProjects() {
        return Result.success(dolphinSchedulerService.listProjects());
    }

    @Operation(summary = "创建项目")
    @PostMapping("/projects")
    @RequirePermission("metric:write")
    @AuditLog(action = "createProject", module = "dolphinscheduler")
    public Result<Long> createProject(@RequestBody DolphinSchedulerDTO.CreateProcessRequest request) {
        return Result.success(dolphinSchedulerService.createProject(
                request.getName(), request.getDescription()));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "工作流列表")
    @GetMapping("/process-definitions")
    public Result<List<DolphinSchedulerDTO.ProcessDefinition>> listProcessDefinitions(
            @RequestParam Long projectCode) {
        return Result.success(dolphinSchedulerService.listProcessDefinitions(projectCode));
    }

    @Operation(summary = "创建工作流")
    @PostMapping("/process-definitions")
    @RequirePermission("metric:write")
    @AuditLog(action = "createProcessDefinition", module = "dolphinscheduler")
    public Result<Long> createProcessDefinition(
            @Valid @RequestBody DolphinSchedulerDTO.CreateProcessRequest request) {
        return Result.success(dolphinSchedulerService.createProcessDefinition(request));
    }

    @Operation(summary = "触发执行")
    @PostMapping("/trigger/{processDefinitionCode}")
    @RequirePermission("metric:write")
    @AuditLog(action = "triggerProcess", module = "dolphinscheduler")
    public Result<Void> triggerProcess(@PathVariable Long processDefinitionCode) {
        dolphinSchedulerService.triggerProcess(processDefinitionCode);
        return Result.success();
    }

    @RequirePermission("metric:read")
    @Operation(summary = "实例详情")
    @GetMapping("/instances/{id}")
    public Result<DolphinSchedulerDTO.ProcessInstance> getProcessInstance(@PathVariable Long id) {
        return Result.success(dolphinSchedulerService.getProcessInstance(id));
    }

    @Operation(summary = "同步本地任务到DS")
    @PostMapping("/sync/{scheduleTaskId}")
    @RequirePermission("metric:write")
    public Result<Void> syncTask(@PathVariable Long scheduleTaskId) {
        dolphinSchedulerService.syncTaskToDolphinScheduler(scheduleTaskId);
        return Result.success();
    }
}
