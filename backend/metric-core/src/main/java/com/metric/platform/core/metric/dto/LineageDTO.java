package com.metric.platform.core.metric.dto;

import lombok.Data;
import java.util.List;

@Data
public class LineageDTO {
    private String metricCode;
    private String metricName;
    private List<LineageNode> nodes;
    private List<LineageEdge> edges;

    @Data
    public static class LineageNode {
        private String id;
        private String code;
        private String name;
        private String level;
        private String type;
        private String description;
        private String updateTime;
        private String department;
        private String businessDomain;
        private String owner;
    }

    @Data
    public static class LineageEdge {
        private String source;
        private String target;
        private String relationType;
    }

    @Data
    public static class ImpactAnalysisRequest {
        private String metricCode;
    }

    @Data
    public static class ImpactAnalysisResult {
        private String metricCode;
        private String metricName;
        private int impactMetrics;
        private int impactReports;
        private int impactTasks;
        private int dataSources;
        private int impactScore;
        private List<KeyPath> keyPaths;
        private List<KeyPath> criticalPaths;
    }

    @Data
    public static class KeyPath {
        private String code;
        private String name;
    }

    @Data
    public static class MetricSearchResult {
        private String code;
        private String name;
    }
}
