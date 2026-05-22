package com.metric.platform.core.metric.dto;

import lombok.Data;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class MetricDTO {
    private Long id;
    private String metricCode;
    private String metricName;
    private String aliasName;
    private String metricType;
    private String businessDomain;
    private String timePeriod;
    private String organization;
    private String device;
    private String equipment;
    private String sqlQuery;
    private String sqlCalculate;
    private String category;
    private String description;
    private String unit;
    private String lifecycle;
    private String dataReliability;
    private String businessOwner;
    private String technicalOwner;
    private String dataSteward;
    private String currentVersion;
    private Integer viewCount;
    private Integer subscribeCount;
    private BigDecimal rating;
    private Integer ratingCount;
    private Integer status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<Long> tagIds;
    private List<String> tagNames;
    private List<Long> dimensionIds;
    private List<String> dimensionNames;
    private List<Long> relatedAtomicMetricIds;

    @Data
    public static class CreateRequest {
        @NotBlank(message = "指标编码不能为空")
        @Size(max = 128, message = "指标编码不能超过128字符")
        private String metricCode;
        @NotBlank(message = "指标名称不能为空")
        @Size(max = 128, message = "指标名称不能超过128字符")
        private String metricName;
        private String aliasName;
        @NotBlank(message = "指标类型不能为空")
        private String metricType;
        private String businessDomain;
        private String timePeriod;
        private String organization;
        private String device;
        private String equipment;
        private String sqlQuery;
        private String sqlCalculate;
        private String category;
        private String description;
        private String unit;
        private String lifecycle;
        private String dataReliability;
        private String businessOwner;
        private String technicalOwner;
        private String dataSteward;
        private List<Long> tagIds;
        private List<Long> dimensionIds;
        private List<Long> relatedAtomicMetricIds;
    }

    @Data
    public static class UpdateRequest {
        @NotBlank(message = "指标名称不能为空")
        private String metricName;
        private String aliasName;
        private String businessDomain;
        private String timePeriod;
        private String organization;
        private String device;
        private String equipment;
        private String sqlQuery;
        private String sqlCalculate;
        private String category;
        private String description;
        private String unit;
        private String lifecycle;
        private String dataReliability;
        private String businessOwner;
        private String technicalOwner;
        private String dataSteward;
        private List<Long> tagIds;
        private List<Long> dimensionIds;
        private List<Long> relatedAtomicMetricIds;
    }

    @Data
    public static class QueryRequest {
        private int page = 1;
        @Max(100)
        private int size = 20;
        private String keyword;
        private String metricType;
        private String businessDomain;
        private String lifecycle;
        private String category;
        private Long tagId;
        private Long dimensionId;
        private String sortBy;
        private String sortOrder = "desc";
    }

    @Data
    public static class BatchClassifyRequest {
        @NotNull(message = "指标ID列表不能为空")
        @Size(min = 1, message = "至少选择一个指标")
        private List<Long> metricIds;
        private String businessDomain;
        private String category;
    }

    @Data
    public static class BatchTagRequest {
        @NotNull(message = "指标ID列表不能为空")
        @Size(min = 1, message = "至少选择一个指标")
        private List<Long> metricIds;
        @NotNull(message = "标签ID列表不能为空")
        @Size(min = 1, message = "至少选择一个标签")
        private List<Long> tagIds;
        private Boolean replace;
    }

    @Data
    public static class LifecycleRequest {
        @NotBlank(message = "生命周期状态不能为空")
        private String lifecycle;
        private String reason;
    }
}
