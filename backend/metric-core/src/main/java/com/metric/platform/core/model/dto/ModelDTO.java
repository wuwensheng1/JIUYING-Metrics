package com.metric.platform.core.model.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.validation.constraints.NotBlank;

@Data
public class ModelDTO {
    private Long id;
    private String name;
    private String modelType;
    private String version;
    private String status;
    private BigDecimal accuracy;
    private String relatedMetrics;
    private String description;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    public static class CreateRequest {
        @NotBlank(message = "模型名称不能为空")
        private String name;
        @NotBlank(message = "模型类型不能为空")
        private String modelType;
        private String version;
        private String description;
        private String relatedMetrics;
    }

    @Data
    public static class UpdateRequest {
        @NotBlank(message = "模型名称不能为空")
        private String name;
        private String modelType;
        private String version;
        private String status;
        private BigDecimal accuracy;
        private String relatedMetrics;
        private String description;
    }
}
