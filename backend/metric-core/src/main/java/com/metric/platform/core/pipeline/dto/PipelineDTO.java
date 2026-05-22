package com.metric.platform.core.pipeline.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class PipelineDTO {

    @Data
    public static class PipelineDefinition {
        private Long id;
        private String name;
        private String description;
        private String sourceQuery;
        private String targetTable;
        private Long dataSourceId;
        private String cronExpression;
        private String status;
        private Long dsProcessCode;
        private Long dsScheduleId;
        private LocalDateTime lastRunTime;
        private LocalDateTime createdAt;
    }

    @Data
    public static class CreatePipelineRequest {
        @NotBlank(message = "管道名称不能为空")
        private String name;
        private String description;
        @NotBlank(message = "源查询SQL不能为空")
        private String sourceQuery;
        @NotBlank(message = "目标表名不能为空")
        private String targetTable;
        @NotNull(message = "数据源ID不能为空")
        private Long dataSourceId;
        private String cronExpression;
    }

    @Data
    public static class PipelineExecutionResult {
        private Long pipelineId;
        private String status;
        private int rowsExtracted;
        private int rowsLoaded;
        private long durationMs;
        private String message;
        private LocalDateTime executedAt;
    }

    @Data
    public static class MetricCalculationResult {
        private String metricCode;
        private String metricName;
        private Double value;
        private String dimensionType;
        private String dimensionValue;
        private LocalDateTime calculatedAt;
    }

    @Data
    public static class PipelineRunRequest {
        private Long pipelineId;
        private boolean syncToDolphinScheduler;
    }

    @Data
    public static class E2ETestResult {
        private boolean success;
        private String message;
        private List<String> steps;
        private Map<String, Object> metrics;
    }

    @Data
    public static class ExecutionLog {
        private Long id;
        private Long taskId;
        private String status;
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private Long durationMs;
        private String logContent;
    }
}
