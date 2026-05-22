package com.metric.platform.core.ai.diagnosis;

import com.metric.platform.core.ai.dto.AiDTO;
import com.metric.platform.core.ai.service.QueryGatewayService;
import com.metric.platform.core.ai.service.SuperSonicProxyService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Lazy;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Component
public class CrossMetricCorrelator {

    private final JdbcTemplate jdbcTemplate;
    private final AnomalyDetector anomalyDetector;
    private final SuperSonicProxyService superSonicProxy;
    private final QueryGatewayService queryGatewayService;

    private static final double CORRELATION_THRESHOLD = 0.05;
    private static final int MAX_LAG_DAYS = 3;

    public CrossMetricCorrelator(JdbcTemplate jdbcTemplate,
                                  AnomalyDetector anomalyDetector,
                                  SuperSonicProxyService superSonicProxy,
                                  @Lazy QueryGatewayService queryGatewayService) {
        this.jdbcTemplate = jdbcTemplate;
        this.anomalyDetector = anomalyDetector;
        this.superSonicProxy = superSonicProxy;
        this.queryGatewayService = queryGatewayService;
    }

    public AiDTO.CorrelationDetail correlate(String metricCode, LocalDate date,
                                              AiDTO.RootCauseDetail rootCause) {
        List<String> allMetrics = getAllMetricCodes(metricCode);
        List<AiDTO.RelatedMetricDetail> relatedMetrics = new ArrayList<>();

        for (String otherCode : allMetrics) {
            AiDTO.AnomalyResult otherAnomaly = anomalyDetector.detect(otherCode, date);
            if (!otherAnomaly.isAnomaly()) continue;

            String otherName = getMetricName(otherCode);
            String direction = otherAnomaly.getChangeRate() > 0 ? "up" : "down";
            double otherChangeRate = otherAnomaly.getChangeRate();

            boolean sameDimAnomaly = false;
            if (rootCause != null && !"全部".equals(rootCause.getRootCause())) {
                sameDimAnomaly = checkDimensionAnomaly(otherCode, date, rootCause.getRootCause());
            }

            double strength = calculateStrength(otherAnomaly, sameDimAnomaly,
                    direction, rootCause);
            String plausibility = evaluatePlausibility(metricCode, otherCode, direction,
                    rootCause != null ? (rootCause.getMetricType() != null ? "down" : "unknown") : "unknown");
            String relationType = determineRelationType(sameDimAnomaly, direction,
                    rootCause != null ? rootCause.getRootCause() : "");

            AiDTO.RelatedMetricDetail rm = new AiDTO.RelatedMetricDetail();
            rm.setMetricCode(otherCode);
            rm.setMetricName(otherName);
            rm.setSameDayAnomaly(true);
            rm.setSameDimensionAnomaly(sameDimAnomaly);
            rm.setDirection(direction);
            rm.setChangeRate(Math.round(otherChangeRate * 10000.0) / 10000.0);
            rm.setCorrelationStrength(Math.round(strength * 1000.0) / 1000.0);
            rm.setPlausibility(plausibility);
            rm.setRelationType(relationType);

            if (superSonicProxy.isEnabled() && strength > 0.5 && sameDimAnomaly) {
                try {
                    String verifyQ = rootCause.getRootCause() + "的" + otherName + "变化趋势";
                    AiDTO.Nl2SqlResponse resp = queryGatewayService.query(verifyQ, null, null, null);
                    if (resp != null && resp.getResult() != null && !resp.getResult().isEmpty()) {
                        rm.setVerificationSuccess(true);
                        rm.setVerificationData(resp.getResult());
                    }
                } catch (Exception e) {
                    log.debug("SuperSonic因果验证失败: {}", e.getMessage());
                    rm.setVerificationSuccess(false);
                }
            }

            relatedMetrics.add(rm);
        }

        relatedMetrics.sort((a, b) -> Double.compare(b.getCorrelationStrength(),
                a.getCorrelationStrength()));
        if (relatedMetrics.size() > 5) {
            relatedMetrics = relatedMetrics.subList(0, 5);
        }

        List<AiDTO.LaggedCorrelation> laggedCorrelations = computeLaggedCorrelations(
                metricCode, date, allMetrics);

        boolean externalHint = relatedMetrics.isEmpty()
                && laggedCorrelations.isEmpty()
                && (rootCause == null || rootCause.getPs() < 0.3);

        String hypothesis = buildHypothesis(metricCode, relatedMetrics, laggedCorrelations,
                rootCause, externalHint);

        AiDTO.CorrelationDetail detail = new AiDTO.CorrelationDetail();
        detail.setRelatedMetrics(relatedMetrics);
        detail.setLaggedCorrelations(laggedCorrelations);
        detail.setExternalFactorHint(externalHint);
        detail.setHypothesis(hypothesis);
        detail.setHypothesisType(externalHint ? "external" : "data_driven");
        return detail;
    }

    private List<AiDTO.LaggedCorrelation> computeLaggedCorrelations(String metricCode,
                                                                      LocalDate date,
                                                                      List<String> allMetrics) {
        List<AiDTO.LaggedCorrelation> results = new ArrayList<>();

        List<Map<String, Object>> targetRows = jdbcTemplate.queryForList(
                "SELECT stat_date, metric_value FROM metric_value_daily " +
                        "WHERE metric_code = ? AND dimension_type = 'total' " +
                        "AND stat_date BETWEEN ? AND ? ORDER BY stat_date",
                metricCode, date.minusDays(MAX_LAG_DAYS + 14), date);

        if (targetRows.size() < 7) return results;

        for (String otherCode : allMetrics) {
            try {
                List<Map<String, Object>> otherRows = jdbcTemplate.queryForList(
                        "SELECT stat_date, metric_value FROM metric_value_daily " +
                                "WHERE metric_code = ? AND dimension_type = 'total' " +
                                "AND stat_date BETWEEN ? AND ? ORDER BY stat_date",
                        otherCode, date.minusDays(MAX_LAG_DAYS + 14), date);

                if (otherRows.size() < 7) continue;

                Map<LocalDate, Double> otherMap = new LinkedHashMap<>();
                for (Map<String, Object> row : otherRows) {
                    LocalDate d = LocalDate.parse(row.get("stat_date").toString());
                    otherMap.put(d, ((Number) row.get("metric_value")).doubleValue());
                }

                double bestCorr = 0;
                int bestLag = 0;

                for (int lag = 1; lag <= MAX_LAG_DAYS; lag++) {
                    List<double[]> pairs = new ArrayList<>();
                    for (Map<String, Object> tr : targetRows) {
                        LocalDate tDate = LocalDate.parse(tr.get("stat_date").toString());
                        LocalDate shiftedDate = tDate.minusDays(lag);
                        if (otherMap.containsKey(shiftedDate)) {
                            pairs.add(new double[]{
                                    ((Number) tr.get("metric_value")).doubleValue(),
                                    otherMap.get(shiftedDate)
                            });
                        }
                    }

                    if (pairs.size() < 5) continue;

                    double corr = pearsonCorrelation(pairs);
                    if (Math.abs(corr) > Math.abs(bestCorr)) {
                        bestCorr = corr;
                        bestLag = lag;
                    }
                }

                if (Math.abs(bestCorr) > 0.6) {
                    String otherName = getMetricName(otherCode);
                    AiDTO.AnomalyResult lagAnomaly = anomalyDetector.detect(otherCode,
                            date.minusDays(bestLag));

                    AiDTO.LaggedCorrelation lc = new AiDTO.LaggedCorrelation();
                    lc.setMetricCode(otherCode);
                    lc.setMetricName(otherName);
                    lc.setLagDays(bestLag);
                    lc.setCorrelation(Math.round(bestCorr * 1000.0) / 1000.0);
                    lc.setDirection(bestCorr > 0 ? "same" : "opposite");
                    lc.setChangeRate(lagAnomaly.isAnomaly() ? lagAnomaly.getChangeRate() : 0);
                    lc.setInterpretation(buildLagInterpretation(otherName, bestLag,
                            bestCorr, lc.getDirection()));
                    results.add(lc);
                }
            } catch (Exception e) {
                log.debug("时滞关联计算失败[{}]: {}", otherCode, e.getMessage());
            }
        }

        results.sort((a, b) -> Double.compare(Math.abs(b.getCorrelation()),
                Math.abs(a.getCorrelation())));
        if (results.size() > 3) {
            results = results.subList(0, 3);
        }
        return results;
    }

    private double pearsonCorrelation(List<double[]> pairs) {
        int n = pairs.size();
        if (n < 3) return 0;

        double sumX = 0, sumY = 0;
        for (double[] p : pairs) { sumX += p[0]; sumY += p[1]; }
        double meanX = sumX / n;
        double meanY = sumY / n;

        double cov = 0, varX = 0, varY = 0;
        for (double[] p : pairs) {
            double dx = p[0] - meanX;
            double dy = p[1] - meanY;
            cov += dx * dy;
            varX += dx * dx;
            varY += dy * dy;
        }

        if (varX == 0 || varY == 0) return 0;
        return cov / Math.sqrt(varX * varY);
    }

    private String buildLagInterpretation(String metricName, int lag, double corr, String direction) {
        String dirText = "same".equals(direction) ? "同向" : "反向";
        return String.format("%s在%d天前%s变化(相关系数%.2f), 疑似时滞因果",
                metricName, lag, dirText, corr);
    }

    private List<String> getAllMetricCodes(String excludeCode) {
        return jdbcTemplate.queryForList(
                "SELECT DISTINCT metric_code FROM metric_value_daily WHERE dimension_type = 'total'",
                String.class).stream()
                .filter(code -> !code.equals(excludeCode))
                .collect(Collectors.toList());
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

    private boolean checkDimensionAnomaly(String metricCode, LocalDate date, String rootCauseCombo) {
        String[] parts = rootCauseCombo.split("×");
        try {
            List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                    "SELECT region, product_type, data_date, metric_value " +
                            "FROM metric_data WHERE metric_code = ? AND data_date IN (?, ?) " +
                            "ORDER BY data_date",
                    metricCode, date.minusDays(1), date);

            if (rows.size() < 2) return false;

            for (Map<String, Object> row : rows) {
                String region = String.valueOf(row.getOrDefault("region", ""));
                String productType = String.valueOf(row.getOrDefault("product_type", ""));
                String combo = region + "×" + productType;

                boolean matches = true;
                for (String part : parts) {
                    if (!combo.contains(part.trim())) {
                        matches = false;
                        break;
                    }
                }
                if (matches) return true;
            }
        } catch (Exception e) {
            log.debug("同维度异常检查失败: {}", e.getMessage());
        }
        return false;
    }

    private double calculateStrength(AiDTO.AnomalyResult anomaly, boolean sameDim,
                                      String direction, AiDTO.RootCauseDetail rootCause) {
        double base = Math.min(Math.abs(anomaly.getChangeRate()) / 0.1, 1.0) * 0.4;
        double dimBonus = sameDim ? 0.3 : 0;
        double dirBonus = 0.3;
        return Math.min(base + dimBonus + dirBonus, 1.0);
    }

    private String evaluatePlausibility(String m1, String m2, String dir2, String dir1) {
        if (dir1.equals(dir2)) return "high";
        Set<String> pair = Set.of(m1, m2);
        if ((pair.contains("prod_output") && pair.contains("energy_consumption"))
                || (pair.contains("prod_output") && pair.contains("quality_rate"))) {
            return "medium";
        }
        return "low";
    }

    private String determineRelationType(boolean sameDim, String dir, String rootCause) {
        if (sameDim) return "一致";
        return "相关";
    }

    private String buildHypothesis(String metricCode, List<AiDTO.RelatedMetricDetail> related,
                                    List<AiDTO.LaggedCorrelation> lagged,
                                    AiDTO.RootCauseDetail rootCause, boolean externalHint) {
        String metricName = getMetricName(metricCode);
        if (externalHint) {
            return "未找到显著的维度归因或跨指标关联，可能由外部因素导致（政策变化/市场波动/数据异常/业务操作）";
        }

        if (related.isEmpty() && lagged.isEmpty()) {
            return metricName + "异常，但未发现同期其他指标异常";
        }

        StringBuilder sb = new StringBuilder();
        sb.append(metricName);

        if (rootCause != null && !"全部".equals(rootCause.getRootCause())) {
            sb.append("在").append(rootCause.getRootCause()).append("处异常");
        }

        List<AiDTO.RelatedMetricDetail> highRel = related.stream()
                .filter(r -> "high".equals(r.getPlausibility()) || "medium".equals(r.getPlausibility()))
                .collect(Collectors.toList());

        if (!highRel.isEmpty()) {
            sb.append("，同期");
            for (int i = 0; i < highRel.size(); i++) {
                AiDTO.RelatedMetricDetail r = highRel.get(i);
                if (i > 0) sb.append("、");
                sb.append(r.getMetricName());
                sb.append(r.getDirection().equals("down") ? "下降" : "上升");
                sb.append(String.format("%.1f%%", Math.abs(r.getChangeRate()) * 100));
            }
            sb.append("，疑似存在关联影响");
        }

        if (!lagged.isEmpty()) {
            sb.append("；时滞关联：");
            for (int i = 0; i < lagged.size(); i++) {
                AiDTO.LaggedCorrelation lc = lagged.get(i);
                if (i > 0) sb.append("、");
                sb.append(lc.getMetricName());
                sb.append(lc.getLagDays()).append("天前");
                sb.append("same".equals(lc.getDirection()) ? "同向" : "反向");
                sb.append("变化(r=").append(String.format("%.2f", lc.getCorrelation())).append(")");
            }
        }

        boolean hasEfficiency = related.stream()
                .anyMatch(r -> r.getMetricCode().equals("energy_consumption") && r.getDirection().equals("up"));
        if (hasEfficiency) {
            sb.append("，能耗上升+产量下降疑似设备效率下降");
        }

        return sb.toString();
    }
}
