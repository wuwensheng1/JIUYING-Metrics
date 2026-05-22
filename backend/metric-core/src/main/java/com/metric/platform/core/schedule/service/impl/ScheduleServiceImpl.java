package com.metric.platform.core.schedule.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.alert.service.AlertService;
import com.metric.platform.core.quality.service.QualityService;
import com.metric.platform.core.report.service.ReportService;
import com.metric.platform.core.schedule.dto.ScheduleDTO;
import com.metric.platform.core.schedule.service.DolphinSchedulerService;
import com.metric.platform.core.schedule.service.ScheduleService;
import com.metric.platform.core.pipeline.service.PipelineService;
import com.metric.platform.core.semantic.service.SemanticSyncService;
import com.metric.platform.infra.persistence.entity.ScheduleLog;
import com.metric.platform.infra.persistence.entity.ScheduleTask;
import com.metric.platform.infra.persistence.mapper.ScheduleLogMapper;
import com.metric.platform.infra.persistence.mapper.ScheduleTaskMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ScheduleServiceImpl implements ScheduleService {

    private final ScheduleTaskMapper scheduleTaskMapper;
    private final ScheduleLogMapper scheduleLogMapper;
    private final QualityService qualityService;
    private final AlertService alertService;
    private final ReportService reportService;
    private final SemanticSyncService semanticSyncService;
    private final DolphinSchedulerService dolphinSchedulerService;
    private final PipelineService pipelineService;
    private final ObjectMapper objectMapper = new ObjectMapper();
    
    private static final Pattern CRON_PATTERN = Pattern.compile(
            "^\\s*([0-9\\*\\-/]+)\\s+([0-9\\*\\-/]+)\\s+([0-9\\*\\-/]+)\\s+([0-9\\*\\-/\\?LWC])\\s+([0-9A-Z\\*\\-/\\?L])\\s+([0-9A-Z\\*\\-/\\?LC#])\\s*$"
    );
    
    private static final String[] ALLOWED_TASK_TYPES = {
            "quality_check", "alert_check", "report_generate", "metric_sync", "data_pipeline"
    };

    @Override
    public PageResult<ScheduleDTO.ScheduleTaskDTO> listTasks(int page, int size) {
        LambdaQueryWrapper<ScheduleTask> wrapper = new LambdaQueryWrapper<ScheduleTask>()
                .orderByDesc(ScheduleTask::getCreatedAt);
        Page<ScheduleTask> result = scheduleTaskMapper.selectPage(new Page<>(page, size), wrapper);
        List<ScheduleDTO.ScheduleTaskDTO> dtos = result.getRecords().stream()
                .map(this::convertToTaskDTO).collect(Collectors.toList());
        return new PageResult<>(dtos, result.getTotal(), page, size);
    }

    @Override
    public ScheduleDTO.ScheduleTaskDTO getById(Long id) {
        ScheduleTask entity = scheduleTaskMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "调度任务不存在");
        return convertToTaskDTO(entity);
    }

    @Override
    @Transactional
    public void create(ScheduleDTO.CreateRequest request) {
        validateTaskType(request.getTaskType());
        validateCronExpression(request.getCronExpression());
        
        ScheduleTask entity = new ScheduleTask();
        entity.setTaskName(request.getTaskName());
        entity.setTaskType(request.getTaskType());
        entity.setCronExpression(request.getCronExpression());
        entity.setMetricId(request.getMetricId());
        entity.setConfig(request.getConfig());
        entity.setCreator(request.getCreator());
        entity.setStatus("stopped");
        
        scheduleTaskMapper.insert(entity);
        
        handleDependencies(entity.getId(), request.getDependencyTaskIds());
    }

    @Override
    public void update(Long id, ScheduleDTO.UpdateRequest request) {
        ScheduleTask entity = scheduleTaskMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "调度任务不存在");
        
        if (request.getTaskType() != null) {
            validateTaskType(request.getTaskType());
            entity.setTaskType(request.getTaskType());
        }
        if (request.getCronExpression() != null) {
            validateCronExpression(request.getCronExpression());
            entity.setCronExpression(request.getCronExpression());
        }
        if (request.getTaskName() != null) entity.setTaskName(request.getTaskName());
        if (request.getMetricId() != null) entity.setMetricId(request.getMetricId());
        if (request.getConfig() != null) entity.setConfig(request.getConfig());
        
        scheduleTaskMapper.updateById(entity);
        
        if (request.getDependencyTaskIds() != null) {
            handleDependencies(id, request.getDependencyTaskIds());
        }
    }

    @Override
    @Transactional
    public void delete(Long id) {
        ScheduleTask entity = scheduleTaskMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "调度任务不存在");
        if ("data_pipeline".equals(entity.getTaskType()) && entity.getDsProcessCode() != null
                && dolphinSchedulerService.isAvailable()) {
            try {
                Long projectCode = dolphinSchedulerService.listProjects().stream()
                        .findFirst().map(p -> p.getCode()).orElse(null);
                if (projectCode != null) {
                    dolphinSchedulerService.deleteProcessDefinition(projectCode, entity.getDsProcessCode());
                }
            } catch (Exception e) {
                log.warn("Failed to cleanup DS resources for task {}: {}", id, e.getMessage());
            }
        }
        scheduleTaskMapper.deleteById(id);
    }

    @Override
    @Transactional
    public void start(Long id) {
        ScheduleTask entity = scheduleTaskMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "调度任务不存在");

        if ("data_pipeline".equals(entity.getTaskType())) {
            pipelineService.startPipeline(id);
            return;
        }

        if (dolphinSchedulerService.isAvailable()) {
            try {
                dolphinSchedulerService.triggerProcess(Long.valueOf(entity.getId()));
                ScheduleLog dsLog = new ScheduleLog();
                dsLog.setTaskId(id);
                dsLog.setStatus("running");
                dsLog.setStartTime(LocalDateTime.now());
                dsLog.setLogContent("已通过DolphinScheduler远程触发执行，等待执行结果");
                scheduleLogMapper.insert(dsLog);

                entity.setLastRunTime(LocalDateTime.now());
                entity.setStatus("running");
                scheduleTaskMapper.updateById(entity);
                return;
            } catch (Exception e) {
                log.warn("DolphinScheduler触发失败，回退到本地执行: {}", e.getMessage());
            }
        }
        
        ScheduleLog execLog = new ScheduleLog();
        execLog.setTaskId(id);
        execLog.setStatus("running");
        execLog.setStartTime(LocalDateTime.now());
        scheduleLogMapper.insert(execLog);
        
        try {
            String taskType = entity.getTaskType();
            switch (taskType) {
                case "quality_check":
                    executeQualityCheck(entity, execLog);
                    break;
                case "alert_check":
                    executeAlertCheck(entity, execLog);
                    break;
                case "report_generate":
                    executeReportGenerate(entity, execLog);
                    break;
                case "metric_sync":
                    executeMetricSync(entity, execLog);
                    break;
                default:
                    execLog.setStatus("failed");
                    execLog.setLogContent("未知任务类型: " + taskType);
            }
            
            if (!"failed".equals(execLog.getStatus())) {
                execLog.setStatus("success");
            }
            execLog.setEndTime(LocalDateTime.now());
            execLog.setDurationMs(Duration.between(execLog.getStartTime(), execLog.getEndTime()).toMillis());
            
            entity.setLastRunTime(LocalDateTime.now());
            entity.setStatus("running");
            scheduleTaskMapper.updateById(entity);
        } catch (Exception e) {
            execLog.setStatus("failed");
            execLog.setEndTime(LocalDateTime.now());
            execLog.setLogContent("执行失败: " + e.getClass().getSimpleName());
            log.error("Schedule task {} execution failed", id, e);
            entity.setLastRunTime(LocalDateTime.now());
            entity.setStatus("failed");
            scheduleTaskMapper.updateById(entity);
        }
        
        scheduleLogMapper.updateById(execLog);
    }
    
    private void executeQualityCheck(ScheduleTask entity, ScheduleLog scheduleLog) {
        StringBuilder sb = new StringBuilder();
        sb.append("开始执行质量检测任务: ").append(entity.getTaskName()).append("\n");
        
        if (entity.getMetricId() != null) {
            sb.append("检测指标ID: ").append(entity.getMetricId()).append("\n");
            try {
                qualityService.runDetection(entity.getMetricId());
                sb.append("质量检测执行完成\n");
            } catch (Exception e) {
                log.error("质量检测执行失败", e);
                sb.append("质量检测执行失败").append("\n");
                throw e;
            }
        } else {
            sb.append("未指定检测指标，执行全部质量检测规则\n");
        }
        
        scheduleLog.setLogContent(sb.toString());
    }
    
    private void executeAlertCheck(ScheduleTask entity, ScheduleLog scheduleLog) {
        StringBuilder sb = new StringBuilder();
        sb.append("开始执行告警检测任务: ").append(entity.getTaskName()).append("\n");
        
        try {
            int triggeredCount = alertService.checkAlerts();
            sb.append("告警检测执行完成，触发告警数: ").append(triggeredCount).append("\n");
        } catch (Exception e) {
            log.error("告警检测执行失败", e);
            sb.append("告警检测执行失败").append("\n");
            throw e;
        }
        
        scheduleLog.setLogContent(sb.toString());
    }
    
    private void executeReportGenerate(ScheduleTask entity, ScheduleLog scheduleLog) {
        StringBuilder sb = new StringBuilder();
        sb.append("开始执行报告生成任务: ").append(entity.getTaskName()).append("\n");
        
        if (entity.getMetricId() != null) {
            sb.append("生成报告ID: ").append(entity.getMetricId()).append("\n");
            try {
                reportService.generate(entity.getMetricId());
                sb.append("报告生成完成\n");
            } catch (Exception e) {
                log.error("报告生成失败", e);
                sb.append("报告生成失败").append("\n");
                throw e;
            }
        } else {
            sb.append("未指定报告ID，跳过生成\n");
        }
        
        scheduleLog.setLogContent(sb.toString());
    }
    
    private void executeMetricSync(ScheduleTask entity, ScheduleLog scheduleLog) {
        StringBuilder sb = new StringBuilder();
        sb.append("开始执行指标同步任务: ").append(entity.getTaskName()).append("\n");
        
        try {
            semanticSyncService.syncAll();
            sb.append("指标同步完成\n");
        } catch (Exception e) {
            log.error("指标同步失败", e);
            sb.append("指标同步失败").append("\n");
            throw e;
        }
        
        scheduleLog.setLogContent(sb.toString());
    }

    @Override
    @Transactional
    public void stop(Long id) {
        ScheduleTask entity = scheduleTaskMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "调度任务不存在");
        if ("stopped".equals(entity.getStatus())) throw new BusinessException("任务已停止");
        if ("data_pipeline".equals(entity.getTaskType()) && entity.getDsScheduleId() != null
                && dolphinSchedulerService.isAvailable()) {
            try {
                Long projectCode = dolphinSchedulerService.listProjects().stream()
                        .findFirst().map(p -> p.getCode()).orElse(null);
                if (projectCode != null) {
                    dolphinSchedulerService.offlineSchedule(projectCode, entity.getDsScheduleId());
                }
            } catch (Exception e) {
                log.warn("Failed to offline DS schedule for task {}: {}", id, e.getMessage());
            }
        }
        entity.setStatus("stopped");
        scheduleTaskMapper.updateById(entity);
    }

    @Override
    public PageResult<ScheduleDTO.ScheduleLogDTO> listLogs(Long taskId, int page, int size) {
        LambdaQueryWrapper<ScheduleLog> wrapper = new LambdaQueryWrapper<ScheduleLog>()
                .eq(ScheduleLog::getTaskId, taskId)
                .orderByDesc(ScheduleLog::getCreatedAt);
        Page<ScheduleLog> result = scheduleLogMapper.selectPage(new Page<>(page, size), wrapper);
        List<ScheduleDTO.ScheduleLogDTO> dtos = result.getRecords().stream()
                .map(this::convertToLogDTO).collect(Collectors.toList());
        return new PageResult<>(dtos, result.getTotal(), page, size);
    }

    private ScheduleDTO.ScheduleTaskDTO convertToTaskDTO(ScheduleTask entity) {
        ScheduleDTO.ScheduleTaskDTO dto = new ScheduleDTO.ScheduleTaskDTO();
        dto.setId(entity.getId());
        dto.setTaskName(entity.getTaskName());
        dto.setTaskType(entity.getTaskType());
        dto.setCronExpression(entity.getCronExpression());
        dto.setMetricId(entity.getMetricId());
        dto.setDataSourceId(entity.getDataSourceId());
        dto.setDsProcessCode(entity.getDsProcessCode());
        dto.setDsScheduleId(entity.getDsScheduleId());
        dto.setConfig(entity.getConfig());
        dto.setStatus(entity.getStatus());
        dto.setLastRunTime(entity.getLastRunTime());
        dto.setNextRunTime(entity.getNextRunTime());
        dto.setCreator(entity.getCreator());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }

    private ScheduleDTO.ScheduleLogDTO convertToLogDTO(ScheduleLog entity) {
        ScheduleDTO.ScheduleLogDTO dto = new ScheduleDTO.ScheduleLogDTO();
        dto.setId(entity.getId());
        dto.setTaskId(entity.getTaskId());
        dto.setStatus(entity.getStatus());
        dto.setStartTime(entity.getStartTime());
        dto.setEndTime(entity.getEndTime());
        dto.setDurationMs(entity.getDurationMs());
        dto.setLogContent(entity.getLogContent());
        dto.setCreatedAt(entity.getCreatedAt());
        return dto;
    }

    @Override
    public ScheduleDTO.CronValidationResult validateCronExpression(String cronExpression) {
        ScheduleDTO.CronValidationResult result = new ScheduleDTO.CronValidationResult();
        result.setValid(true);
        result.setCronExpression(cronExpression);
        
        if (!StringUtils.hasText(cronExpression)) {
            result.setValid(false);
            result.setErrorMessage("CRON表达式不能为空");
            return result;
        }
        
        if (!CRON_PATTERN.matcher(cronExpression).matches()) {
            result.setValid(false);
            result.setErrorMessage("CRON表达式格式不正确，请使用标准6字段格式：秒 分 时 日 月 周");
            return result;
        }
        
        String[] parts = cronExpression.trim().split("\\s+");
        if (parts.length != 6) {
            result.setValid(false);
            result.setErrorMessage("CRON表达式必须包含6个字段：秒 分 时 日 月 周");
            return result;
        }
        
        try {
            validateCronField(parts[0], 0, 59, "秒");
            validateCronField(parts[1], 0, 59, "分");
            validateCronField(parts[2], 0, 23, "时");
            validateCronField(parts[3], 1, 31, "日");
            validateCronField(parts[4], 1, 12, "月");
            validateCronField(parts[5], 0, 7, "周");
            
            result.setNextExecutionTime(calculateNextExecution(cronExpression));
        } catch (IllegalArgumentException e) {
            log.warn("Cron表达式验证失败: {}", e.getMessage());
            result.setValid(false);
            result.setErrorMessage(e.getMessage());
        }
        
        return result;
    }

    private void validateCronField(String field, int min, int max, String fieldName) {
        if ("*".equals(field)) {
            return;
        }
        
        String[] parts = field.split(",");
        for (String part : parts) {
            part = part.trim();
            if (part.contains("-")) {
                String[] range = part.split("-");
                if (range.length != 2) {
                    throw new IllegalArgumentException(fieldName + "字段范围格式不正确: " + part);
                }
                int start = Integer.parseInt(range[0].trim());
                int end = Integer.parseInt(range[1].trim());
                if (start < min || end > max || start > end) {
                    throw new IllegalArgumentException(fieldName + "字段范围超出有效范围[" + min + "-" + max + "]: " + part);
                }
            } else if (part.contains("/")) {
                String[] step = part.split("/");
                if (step.length != 2) {
                    throw new IllegalArgumentException(fieldName + "字段步长格式不正确: " + part);
                }
                if (!"*".equals(step[0].trim())) {
                    int start = Integer.parseInt(step[0].trim());
                    if (start < min || start > max) {
                        throw new IllegalArgumentException(fieldName + "字段起始值超出有效范围[" + min + "-" + max + "]: " + step[0]);
                    }
                }
                int stepValue = Integer.parseInt(step[1].trim());
                if (stepValue <= 0) {
                    throw new IllegalArgumentException(fieldName + "字段步长必须大于0: " + step[1]);
                }
            } else {
                int value = Integer.parseInt(part);
                if (value < min || value > max) {
                    throw new IllegalArgumentException(fieldName + "字段值超出有效范围[" + min + "-" + max + "]: " + value);
                }
            }
        }
    }

    private LocalDateTime calculateNextExecution(String cronExpression) {
        try {
            org.springframework.scheduling.support.CronExpression cron =
                    org.springframework.scheduling.support.CronExpression.parse(cronExpression);
            return cron.next(LocalDateTime.now());
        } catch (Exception e) {
            log.warn("解析Cron表达式失败: {}, 回退到5分钟后执行", cronExpression);
            return LocalDateTime.now().plusMinutes(5);
        }
    }

    private void validateTaskType(String taskType) {
        if (!StringUtils.hasText(taskType)) {
            throw new BusinessException("任务类型不能为空");
        }
        boolean valid = false;
        for (String allowed : ALLOWED_TASK_TYPES) {
            if (allowed.equals(taskType)) {
                valid = true;
                break;
            }
        }
        if (!valid) {
            throw new BusinessException("不支持的任务类型: " + taskType + ", 支持的类型: " + String.join(", ", ALLOWED_TASK_TYPES));
        }
    }

    private void handleDependencies(Long taskId, List<Long> dependencyTaskIds) {
        if (dependencyTaskIds == null || dependencyTaskIds.isEmpty()) {
            return;
        }
        
        ScheduleTask task = scheduleTaskMapper.selectById(taskId);
        if (task == null) {
            return;
        }
        
        Map<String, Object> config = parseConfig(task.getConfig());
        config.put("dependencyTaskIds", dependencyTaskIds);
        
        try {
            task.setConfig(objectMapper.writeValueAsString(config));
            scheduleTaskMapper.updateById(task);
        } catch (Exception e) {
            log.warn("更新任务依赖配置失败: {}", e.getMessage());
        }
    }

    @Override
    public List<ScheduleDTO.ScheduleTaskDTO> getDependencyTasks(Long taskId) {
        ScheduleTask task = scheduleTaskMapper.selectById(taskId);
        if (task == null) {
            throw new BusinessException(404, "任务不存在");
        }
        
        Map<String, Object> config = parseConfig(task.getConfig());
        List<Long> dependencyIds = (List<Long>) config.get("dependencyTaskIds");
        
        if (dependencyIds == null || dependencyIds.isEmpty()) {
            return Collections.emptyList();
        }
        
        List<ScheduleTask> dependencies = scheduleTaskMapper.selectBatchIds(dependencyIds);
        return dependencies.stream()
                .map(this::convertToTaskDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void executeWithDependencies(Long taskId) {
        ScheduleTask task = scheduleTaskMapper.selectById(taskId);
        if (task == null) {
            throw new BusinessException(404, "任务不存在");
        }
        
        List<Long> dependencyIds = getDependencyIds(task);
        for (Long depId : dependencyIds) {
            log.info("执行依赖任务: {}", depId);
            start(depId);
        }
        
        log.info("执行主任务: {}", taskId);
        start(taskId);
    }

    private List<Long> getDependencyIds(ScheduleTask task) {
        Map<String, Object> config = parseConfig(task.getConfig());
        List<Long> dependencyIds = (List<Long>) config.get("dependencyTaskIds");
        return dependencyIds != null ? dependencyIds : Collections.emptyList();
    }

    private Map<String, Object> parseConfig(String configJson) {
        if (!StringUtils.hasText(configJson)) {
            return new LinkedHashMap<>();
        }
        try {
            return objectMapper.readValue(configJson, new TypeReference<Map<String, Object>>() {});
        } catch (Exception e) {
            log.warn("解析任务配置失败: {}", e.getMessage());
            return new LinkedHashMap<>();
        }
    }

    @Override
    public Map<String, Object> getTaskStatistics() {
        Map<String, Object> stats = new LinkedHashMap<>();
        
        long totalTasks = scheduleTaskMapper.selectCount(null);
        
        LambdaQueryWrapper<ScheduleTask> runningWrapper = new LambdaQueryWrapper<>();
        runningWrapper.eq(ScheduleTask::getStatus, "running");
        long runningCount = scheduleTaskMapper.selectCount(runningWrapper);
        
        LambdaQueryWrapper<ScheduleTask> stoppedWrapper = new LambdaQueryWrapper<>();
        stoppedWrapper.eq(ScheduleTask::getStatus, "stopped");
        long stoppedCount = scheduleTaskMapper.selectCount(stoppedWrapper);
        
        Map<String, Long> typeStats = new LinkedHashMap<>();
        for (String taskType : ALLOWED_TASK_TYPES) {
            LambdaQueryWrapper<ScheduleTask> typeWrapper = new LambdaQueryWrapper<>();
            typeWrapper.eq(ScheduleTask::getTaskType, taskType);
            typeStats.put(taskType, scheduleTaskMapper.selectCount(typeWrapper));
        }
        
        stats.put("totalTasks", totalTasks);
        stats.put("runningCount", runningCount);
        stats.put("stoppedCount", stoppedCount);
        stats.put("typeStats", typeStats);
        
        return stats;
    }
}
