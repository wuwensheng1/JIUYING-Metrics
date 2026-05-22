package com.metric.platform.core.training.dto;

import lombok.Data;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class TrainingDTO {
    private Long id;
    private String taskName;
    private Long modelId;
    private String modelType;
    private String dataset;
    private String status;
    private Integer progress;
    private Integer epochs;
    private Integer currentEpoch;
    private BigDecimal accuracy;
    private BigDecimal loss;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private String creator;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    public static class CreateRequest {
        @NotBlank(message = "任务名称不能为空")
        private String taskName;
        @NotNull(message = "模型ID不能为空")
        private Long modelId;
        @NotBlank(message = "模型类型不能为空")
        private String modelType;
        private String dataset;
        private Integer epochs;
        private String creator;
    }
}
