package com.metric.platform.core.metric.dto;

import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class MetricCatalogDTO {
    private List<CategoryGroup> categories;
    private List<MetricDTO> hotMetrics;
    private List<MetricDTO> recentMetrics;
    private List<MetricDTO> recommendedMetrics;
    private MetricCatalogStatisticsDTO statistics;

    @Data
    public static class CategoryGroup {
        private String name;
        private Integer count;
        private List<MetricDTO> metrics;
    }

    @Data
    public static class SearchRequest {
        private int page = 1;
        private int size = 20;
        private String keyword;
        private String metricType;
        private String businessDomain;
        private String lifecycle;
        private String category;
        private String dataReliability;
        private Long tagId;
        private Long dimensionId;
        private String sortBy;
        private String sortOrder = "desc";
    }

    @Data
    public static class MetricProfile {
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
        private Integer status;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
        private List<Long> tagIds;
        private List<String> tagNames;
        private List<Long> dimensionIds;
        private List<String> dimensionNames;
        private List<Long> relatedAtomicMetricIds;
        private List<String> relatedAtomicMetricNames;
        private List<MetricVersion> versions;
        private List<MetricLineage> lineages;
        private MetricConsumption consumption;
    }

    @Data
    public static class MetricVersion {
        private String version;
        private String changeLog;
        private String operator;
        private LocalDateTime createdAt;
    }

    @Data
    public static class MetricLineage {
        private Long metricId;
        private String metricCode;
        private String metricName;
        private String relationType;
    }

    @Data
    public static class MetricConsumption {
        private Integer viewCount;
        private Integer subscribeCount;
        private Integer apiCallCount;
        private Integer reportCount;
        private List<ConsumptionTrend> trend;

        @Data
        public static class ConsumptionTrend {
            private String date;
            private Integer views;
            private Integer apiCalls;
        }
    }
}
