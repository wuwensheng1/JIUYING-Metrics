package com.metric.platform.core.ai.diagnosis;

import com.metric.platform.core.ai.dto.AiDTO;
import com.metric.platform.core.ai.service.SchemaMapperService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Component
@RequiredArgsConstructor
public class RootCauseStrategy {

    private final AnomalyDetector anomalyDetector;
    private final HotspotSearcher hotspotSearcher;
    private final CrossMetricCorrelator crossMetricCorrelator;
    private final RecommendationEngine recommendationEngine;
    private final SchemaMapperService schemaMapperService;
    private final JdbcTemplate jdbcTemplate;

    private static final Pattern WHY_PATTERN = Pattern.compile(
            "(.+?)(?:的|为什么|为何|原因|怎么).*(?:下降|上升|变化|波动|异常|降低|减少|增加|增长|跌|涨|变)"
    );

    public boolean canHandle(String question) {
        return WHY_PATTERN.matcher(question).find();
    }

    public AiDTO.Nl2SqlResponse diagnose(String question) {
        Matcher matcher = WHY_PATTERN.matcher(question);
        if (!matcher.find()) {
            return null;
        }

        String metricTerm = matcher.group(1).trim();
        String mappedCode = resolveMetricCode(metricTerm);
        String metricName = getMetricName(mappedCode);

        LocalDate date = getLatestDate(mappedCode);

        AiDTO.DiagnosisResult diagnosis = new AiDTO.DiagnosisResult();

        AiDTO.AnomalyResult anomaly = anomalyDetector.detect(mappedCode, date);
        diagnosis.setAnomaly(anomaly);

        if (!anomaly.isAnomaly()) {
            diagnosis.setRootCause(null);
            diagnosis.setCorrelation(null);
            diagnosis.setRecommendation(null);
            diagnosis.setDisclaimer("指标未检测到显著异常");

            return buildResponse(question, metricName, diagnosis);
        }

        AiDTO.RootCauseDetail rootCause = hotspotSearcher.search(mappedCode, date);
        diagnosis.setRootCause(rootCause);

        AiDTO.CorrelationDetail correlation = crossMetricCorrelator.correlate(
                mappedCode, date, rootCause);
        diagnosis.setCorrelation(correlation);

        AiDTO.RecommendationDetail recommendation = recommendationEngine.recommend(
                anomaly, rootCause, correlation, metricName);
        diagnosis.setRecommendation(recommendation);

        diagnosis.setDisclaimer("基于统计相关性分析, 非因果证明");

        Long recordId = saveDiagnosisRecord(mappedCode, metricName, date, anomaly, rootCause, correlation);
        diagnosis.setRecordId(recordId);

        return buildResponse(question, metricName, diagnosis);
    }

    private String resolveMetricCode(String term) {
        String rewritten = schemaMapperService.rewriteQuery(term);
        try {
            String code = jdbcTemplate.queryForObject(
                    "SELECT metric_code FROM metric_value_daily " +
                            "WHERE (metric_code LIKE ? OR metric_name LIKE ?) " +
                            "AND dimension_type = 'total' LIMIT 1",
                    String.class, "%" + rewritten + "%", "%" + term + "%");
            if (code != null) return code;
        } catch (Exception ignored) {
        }

        try {
            String code = jdbcTemplate.queryForObject(
                    "SELECT metric_code FROM metric_definition " +
                            "WHERE metric_code LIKE ? OR metric_name LIKE ? LIMIT 1",
                    String.class, "%" + rewritten + "%", "%" + term + "%");
            if (code != null) return code;
        } catch (Exception ignored) {
        }

        return rewritten;
    }

    private String getMetricName(String metricCode) {
        try {
            return jdbcTemplate.queryForObject(
                    "SELECT metric_name FROM metric_value_daily WHERE metric_code = ? LIMIT 1",
                    String.class, metricCode);
        } catch (Exception e) {
            return metricCode;
        }
    }

    private LocalDate getLatestDate(String metricCode) {
        try {
            String dateStr = jdbcTemplate.queryForObject(
                    "SELECT MAX(stat_date) FROM metric_value_daily WHERE metric_code = ?",
                    String.class, metricCode);
            return dateStr != null ? LocalDate.parse(dateStr) : LocalDate.now();
        } catch (Exception e) {
            return LocalDate.now();
        }
    }

    private AiDTO.Nl2SqlResponse buildResponse(String question, String metricName,
                                                 AiDTO.DiagnosisResult diagnosis) {
        AiDTO.Nl2SqlResponse response = new AiDTO.Nl2SqlResponse();
        response.setIntent(question);
        response.setSql("-- 根因诊断: " + metricName);
        response.setResult(buildResultRows(diagnosis));
        response.setInterpretation(buildInterpretation(diagnosis, metricName));
        response.setSteps(List.of("异常确认", "根因定位", "跨指标关联", "行动建议"));
        response.setColumns(List.of("layer", "key", "value", "detail"));
        response.setQueryState("DIAGNOSIS_COMPLETE");
        response.setDiagnosisResult(diagnosis);

        List<String> followUps = new ArrayList<>();
        if (diagnosis.getRootCause() != null && !"全部".equals(diagnosis.getRootCause().getRootCause())) {
            followUps.add(diagnosis.getRootCause().getRootCause() + "的详细趋势");
        }
        if (diagnosis.getCorrelation() != null && !diagnosis.getCorrelation().getRelatedMetrics().isEmpty()) {
            AiDTO.RelatedMetricDetail top = diagnosis.getCorrelation().getRelatedMetrics().get(0);
            followUps.add(top.getMetricName() + "的变化原因");
        }
        followUps.add(metricName + "的环比变化");
        response.setRecommendedQuestions(followUps);

        return response;
    }

    private List<Map<String, Object>> buildResultRows(AiDTO.DiagnosisResult diagnosis) {
        List<Map<String, Object>> rows = new ArrayList<>();

        if (diagnosis.getAnomaly() != null) {
            AiDTO.AnomalyResult a = diagnosis.getAnomaly();
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("layer", "异常确认");
            row.put("key", a.isAnomaly() ? "异常" : "正常");
            row.put("value", String.format("%.2f%%", a.getChangeRate() * 100));
            row.put("detail", String.format("显著性%.1fσ, 置信度%.2f, 策略:%s",
                    a.getSignificance(), a.getConfidence(), a.getStrategy()));
            rows.add(row);
        }

        if (diagnosis.getRootCause() != null) {
            AiDTO.RootCauseDetail rc = diagnosis.getRootCause();
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("layer", "根因定位");
            row.put("key", rc.getRootCause());
            row.put("value", String.format("PS=%.2f", rc.getPs()));
            row.put("detail", String.format("类型:%s, 数据充分性:%s, 策略:%s",
                    rc.getMetricType(), rc.getDataSufficiency(), rc.getStrategy()));
            rows.add(row);
        }

        if (diagnosis.getCorrelation() != null) {
            AiDTO.CorrelationDetail c = diagnosis.getCorrelation();
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("layer", "跨指标关联");
            row.put("key", c.getRelatedMetrics().size() + "个关联指标");
            row.put("value", c.isExternalFactorHint() ? "可能外部因素" : "数据驱动");
            row.put("detail", c.getHypothesis());
            rows.add(row);
        }

        return rows;
    }

    private String buildInterpretation(AiDTO.DiagnosisResult diagnosis, String metricName) {
        StringBuilder sb = new StringBuilder();
        if (diagnosis.getAnomaly() != null && !diagnosis.getAnomaly().isAnomaly()) {
            return metricName + "未检测到显著异常" +
                    (diagnosis.getAnomaly().isMeanReversion() ? "（均值回归）" : "");
        }

        sb.append(metricName).append("检测到异常");

        if (diagnosis.getRootCause() != null) {
            sb.append("，根因定位为").append(diagnosis.getRootCause().getRootCause());
            sb.append(String.format("(PS=%.2f)", diagnosis.getRootCause().getPs()));
        }

        if (diagnosis.getCorrelation() != null && diagnosis.getCorrelation().getHypothesis() != null) {
            sb.append("。").append(diagnosis.getCorrelation().getHypothesis());
        }

        return sb.toString();
    }

    private Long saveDiagnosisRecord(String metricCode, String metricName, LocalDate date,
                                      AiDTO.AnomalyResult anomaly, AiDTO.RootCauseDetail rootCause,
                                      AiDTO.CorrelationDetail correlation) {
        try {
            jdbcTemplate.update(
                    "INSERT INTO diagnosis_record (metric_code, metric_name, anomaly_date, " +
                            "anomaly_type, change_rate, significance, top_dimension, top_combo, " +
                            "matched_pattern, created_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())",
                    metricCode, metricName, date,
                    anomaly.getType(), anomaly.getChangeRate(), anomaly.getSignificance(),
                    rootCause != null ? rootCause.getRootCause() : null,
                    rootCause != null && !rootCause.getCandidates().isEmpty()
                            ? rootCause.getCandidates().get(0).getCombo() : null,
                    correlation != null ? correlation.getHypothesisType() : null
            );

            Long id = jdbcTemplate.queryForObject(
                    "SELECT LAST_INSERT_ID()", Long.class);
            return id != null ? id : -1L;
        } catch (Exception e) {
            log.debug("保存诊断记录失败(表可能不存在): {}", e.getMessage());
            return -1L;
        }
    }

    public boolean submitFeedback(Long recordId, boolean helpful, String comment) {
        try {
            int rows = jdbcTemplate.update(
                    "UPDATE diagnosis_record SET feedback = ?, feedback_comment = ?, " +
                            "feedback_at = NOW() WHERE id = ?",
                    helpful ? "helpful" : "unhelpful", comment, recordId);
            return rows > 0;
        } catch (Exception e) {
            log.debug("保存诊断反馈失败: {}", e.getMessage());
            return false;
        }
    }
}
