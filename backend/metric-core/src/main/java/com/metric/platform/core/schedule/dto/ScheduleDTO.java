package com.metric.platform.core.schedule.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class ScheduleDTO {

    @Data
    public static class ScheduleTaskDTO {
        private Long id;
        private String taskName;
        private String taskType;
        private String cronExpression;
        private Long metricId;
        private Long dataSourceId;
        private Long dsProcessCode;
        private Long dsScheduleId;
        private String config;
        private String status;
        private LocalDateTime lastRunTime;
        private LocalDateTime nextRunTime;
        private String creator;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Data
    public static class ScheduleLogDTO {
        private Long id;
        private Long taskId;
        private String status;
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private Long durationMs;
        private String logContent;
        private LocalDateTime createdAt;
    }

    @Data
    public static class CreateRequest {
        @jakarta.validation.constraints.NotBlank(message = "任务名称不能为空")
        private String taskName;
        @jakarta.validation.constraints.NotBlank(message = "任务类型不能为空")
        private String taskType;
        private String cronExpression;
        private Long metricId;
        private String config;
        private String creator;
        private java.util.List<Long> dependencyTaskIds;
    }

    @Data
    public static class UpdateRequest {
        @jakarta.validation.constraints.NotBlank(message = "任务名称不能为空")
        private String taskName;
        @jakarta.validation.constraints.NotBlank(message = "任务类型不能为空")
        private String taskType;
        private String cronExpression;
        private Long metricId;
        private String config;
        private java.util.List<Long> dependencyTaskIds;
    }

    @Data
    public static class CronValidationResult {
        private boolean valid;
        private String cronExpression;
        private String errorMessage;
        private LocalDateTime nextExecutionTime;
    }

    @Data
    public static class StatisticsDTO {
        private Long totalTasks;
        private Long runningCount;
        private Long stoppedCount;
        private java.util.Map<String, Long> typeStats;
    }
}
