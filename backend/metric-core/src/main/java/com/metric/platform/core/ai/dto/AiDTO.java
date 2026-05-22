package com.metric.platform.core.ai.dto;

import lombok.Data;
import java.util.List;
import java.util.Map;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@Data
public class AiDTO {

    @Data
    public static class Nl2SqlRequest {
        @NotBlank(message = "问题不能为空")
        private String question;
        private String dataSourceId;
        private Long chatId;
        private Long agentId;
    }

    @Data
    public static class Nl2SqlResponse {
        private String intent;
        private String sql;
        private List<Map<String, Object>> result;
        private String interpretation;
        private List<String> steps;
        private List<String> columns;
        private Long chatId;
        private Long queryId;
        private List<ParseInfo> parseOptions;
        private List<String> recommendedQuestions;
        private String queryState;
        private DiagnosisResult diagnosisResult;
    }

    @Data
    public static class ParseInfo {
        private Long parseId;
        private String name;
        private String sql;
        private Double score;
        private String type;
    }

    @Data
    public static class ExecuteRequest {
        private Long queryId;
        private Long parseId;
        private Long chatId;
        private String queryText;
    }

    @Data
    public static class ExecuteResponse {
        private String querySql;
        private List<Map<String, Object>> results;
        private List<ColumnInfo> columns;
        private String queryState;
        private String interpretation;
    }

    @Data
    public static class ColumnInfo {
        private String name;
        private String type;
        private String nameExt;
    }

    @Data
    public static class ChatSessionRequest {
        private String name;
        private Long agentId;
    }

    @Data
    public static class ChatSessionResponse {
        private Long chatId;
        private String name;
        private Long agentId;
        private List<String> recommendedQuestions;
    }

    @Data
    public static class RootCauseRequest {
        private String metricName;
        private String timeRange;
        private String dimension;
    }

    @Data
    public static class RootCauseResponse {
        private List<MetricDataPoint> metricData;
        private List<DrillDownItem> drillDownData;
        private List<FactorItem> factors;
        private List<RelatedMetricItem> relatedMetrics;
        private String summary;
        private String recommendation;
    }

    @Data
    public static class MetricDataPoint {
        private String time;
        private Double value;
    }

    @Data
    public static class DrillDownItem {
        private String dimension;
        private String value;
        private Double changeRate;
        private Double contribution;
    }

    @Data
    public static class FactorItem {
        private String name;
        private Double impact;
        private String direction;
        private String description;
    }

    @Data
    public static class RelatedMetricItem {
        private String metricName;
        private Double correlation;
        private String trend;
    }

    @Data
    public static class SuggestResponse {
        private List<String> suggestions;
        private List<ParseInfo> parseOptions;
    }

    @Data
    public static class AgentListResponse {
        private List<AgentInfo> agents;
    }

    @Data
    public static class AgentInfo {
        private Long id;
        private String name;
        private String description;
        private List<String> examples;
        private String status;
    }

    @Data
    public static class DiagnosisResult {
        private Long recordId;
        private AnomalyResult anomaly;
        private RootCauseDetail rootCause;
        private CorrelationDetail correlation;
        private RecommendationDetail recommendation;
        private String disclaimer;
    }

    @Data
    public static class AnomalyResult {
        private boolean anomaly;
        private String type;
        private double significance;
        private double confidence;
        private double baseline;
        private double current;
        private double changeRate;
        private double prevChangeRate;
        private boolean meanReversion;
        private String strategy;
        private int dataPoints;
        private String warning;
    }

    @Data
    public static class RootCauseDetail {
        private String rootCause;
        private double ps;
        private String metricType;
        private String dataSufficiency;
        private String strategy;
        private String warning;
        private List<DimContribution> singleDimensions;
        private List<DimComboContribution> crossDimensions;
        private List<RootCauseCandidate> candidates;
        private MctsStats mctsStats;
    }

    @Data
    public static class DimContribution {
        private String dimension;
        private List<DimValueContribution> values;
    }

    @Data
    public static class DimValueContribution {
        private String value;
        private double current;
        private double prev;
        private double delta;
        private double contribution;
        private double excessContribution;
    }

    @Data
    public static class DimComboContribution {
        private String combo;
        private double current;
        private double prev;
        private double delta;
        private double contribution;
        private double excessContribution;
    }

    @Data
    public static class RootCauseCandidate {
        private String combo;
        private double ps;
        private double delta;
        private double contribution;
    }

    @Data
    public static class MctsStats {
        private int iterations;
        private int candidatesEvaluated;
        private boolean converged;
    }

    @Data
    public static class CorrelationDetail {
        private List<RelatedMetricDetail> relatedMetrics;
        private List<LaggedCorrelation> laggedCorrelations;
        private boolean externalFactorHint;
        private String hypothesis;
        private String hypothesisType;
    }

    @Data
    public static class LaggedCorrelation {
        private String metricCode;
        private String metricName;
        private int lagDays;
        private double correlation;
        private String direction;
        private double changeRate;
        private String interpretation;
    }

    @Data
    public static class RelatedMetricDetail {
        private String metricCode;
        private String metricName;
        private boolean sameDayAnomaly;
        private boolean sameDimensionAnomaly;
        private String direction;
        private double changeRate;
        private double correlationStrength;
        private String plausibility;
        private String relationType;
        private boolean verificationSuccess;
        private List<Map<String, Object>> verificationData;
    }

    @Data
    public static class RecommendationDetail {
        private List<RecommendationItem> recommendations;
        private String generatedBy;
    }

    @Data
    public static class RecommendationItem {
        private String priority;
        private String action;
        private String evidence;
        private double confidence;
        private boolean speculative;
        private String responsibleTeam;
    }

    @Data
    public static class DiagnosisFeedbackRequest {
        @NotNull(message = "记录ID不能为空")
        private Long recordId;
        private boolean helpful;
        private String comment;
    }

    @Data
    public static class DiagnosisFeedbackResponse {
        private boolean success;
        private String message;
    }
}
