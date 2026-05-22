package com.metric.platform.core.quality.dto;

import lombok.Data;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class QualityDTO {

    @Data
    public static class QualityRuleDTO {
        private Long id;
        private String ruleName;
        private Long metricId;
        private String metricName;
        private String ruleType;
        private String frequency;
        private String status;
        private String config;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Data
    public static class CreateRequest {
        @NotBlank(message = "规则名称不能为空")
        private String ruleName;
        @NotNull(message = "指标ID不能为空")
        private Long metricId;
        private String metricName;
        @NotBlank(message = "规则类型不能为空")
        private String ruleType;
        private String frequency;
        private String status;
        private String config;
    }

    @Data
    public static class UpdateRequest {
        @NotBlank(message = "规则名称不能为空")
        private String ruleName;
        @NotNull(message = "指标ID不能为空")
        private Long metricId;
        private String metricName;
        @NotBlank(message = "规则类型不能为空")
        private String ruleType;
        private String frequency;
        private String status;
        private String config;
    }

    @Data
    public static class QueryRequest {
        private int page = 1;
        @Max(100)
        private int size = 20;
        private String keyword;
        private String ruleType;
        private String status;
    }

    @Data
    public static class QualityDetectionDTO {
        private Long id;
        private Long ruleId;
        private String metricName;
        private String ruleName;
        private String result;
        private String detail;
        private LocalDateTime detectTime;
    }

    @Data
    public static class DetectionQueryRequest {
        private int page = 1;
        @Max(100)
        private int size = 20;
        private Long ruleId;
        private String result;
    }

    @Data
    public static class ComplianceCheckRequest {
        private List<Long> metricIds;
        private String metricCode;
    }
}
