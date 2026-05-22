package com.metric.platform.core.training.controller;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.training.dto.TrainingDTO;
import com.metric.platform.core.training.service.TrainingService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

@Tag(name = "训练管理")
@RestController
@RequestMapping("/training")
@RequiredArgsConstructor
public class TrainingController {

    private final TrainingService trainingService;

    @RequirePermission("metric:read")
    @Operation(summary = "训练任务列表")
    @GetMapping("/tasks")
    public Result<PageResult<TrainingDTO>> listTasks(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return Result.success(trainingService.listTasks(page, size));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "任务详情")
    @GetMapping("/tasks/{id}")
    public Result<TrainingDTO> get(@PathVariable Long id) {
        return Result.success(trainingService.getById(id));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "CREATE_TRAINING_TASK", module = "training", description = "创建训练任务")
    @Operation(summary = "创建训练任务")
    @PostMapping("/tasks")
    public Result<Void> create(@Valid @RequestBody TrainingDTO.CreateRequest request) {
        trainingService.create(request);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "PAUSE_TRAINING_TASK", module = "training", description = "暂停任务")
    @Operation(summary = "暂停任务")
    @PutMapping("/tasks/{id}/pause")
    public Result<Void> pause(@PathVariable Long id) {
        trainingService.pause(id);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "RESUME_TRAINING_TASK", module = "training", description = "恢复任务")
    @Operation(summary = "恢复任务")
    @PutMapping("/tasks/{id}/resume")
    public Result<Void> resume(@PathVariable Long id) {
        trainingService.resume(id);
        return Result.success();
    }

    @RequirePermission("metric:delete")
    @AuditLog(action = "DELETE_TRAINING_TASK", module = "training", description = "删除任务")
    @Operation(summary = "删除任务")
    @DeleteMapping("/tasks/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        trainingService.delete(id);
        return Result.success();
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "START_TRAINING", module = "training", description = "启动训练")
    @Operation(summary = "启动训练")
    @PostMapping("/tasks/{id}/start")
    public Result<Void> startTraining(@PathVariable Long id) {
        trainingService.startTraining(id);
        return Result.success();
    }
}
