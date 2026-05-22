package com.metric.platform.core.ai.diagnosis;

import com.metric.platform.core.ai.dto.AiDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Component
@RequiredArgsConstructor
public class AnomalyDetector {

    private final JdbcTemplate jdbcTemplate;

    private static final double THRESHOLD = 0.05;
    private static final int MIN_STATISTICAL_DAYS = 7;

    public AiDTO.AnomalyResult detect(String metricCode, LocalDate date) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT stat_date, metric_value FROM metric_value_daily " +
                        "WHERE metric_code = ? AND dimension_type = 'total' AND stat_date <= ? " +
                        "ORDER BY stat_date DESC LIMIT 31",
                metricCode, date);

        if (rows.isEmpty()) {
            return buildNoData(metricCode);
        }

        List<Double> values = rows.stream()
                .map(r -> ((Number) r.get("metric_value")).doubleValue())
                .collect(Collectors.toList());
        Collections.reverse(values);

        int dataPoints = values.size();
        double current = values.get(values.size() - 1);
        double prev = values.size() >= 2 ? values.get(values.size() - 2) : current;
        double changeRate = prev != 0 ? (current - prev) / Math.abs(prev) : 0;

        double prevChangeRate = 0;
        if (values.size() >= 3) {
            double prevPrev = values.get(values.size() - 3);
            prevChangeRate = prevPrev != 0 ? (prev - prevPrev) / Math.abs(prevPrev) : 0;
        }

        boolean meanReversion = Math.abs(prevChangeRate) > THRESHOLD
                && Math.signum(changeRate) != Math.signum(prevChangeRate);

        if (dataPoints < MIN_STATISTICAL_DAYS) {
            return buildThreshold(current, prev, changeRate, prevChangeRate,
                    meanReversion, dataPoints);
        }

        return buildStatistical(values, current, prev, changeRate, prevChangeRate,
                meanReversion, dataPoints);
    }

    private AiDTO.AnomalyResult buildThreshold(double current, double prev,
                                                double changeRate, double prevChangeRate,
                                                boolean meanReversion, int dataPoints) {
        boolean isAnomaly = Math.abs(changeRate) > THRESHOLD && !meanReversion;
        String type = changeRate > 0 ? "spike" : "dip";

        AiDTO.AnomalyResult r = new AiDTO.AnomalyResult();
        r.setAnomaly(isAnomaly);
        r.setType(type);
        r.setSignificance(Math.abs(changeRate) / THRESHOLD);
        r.setConfidence(meanReversion ? 0.3 : (isAnomaly ? 0.6 : 0.5));
        r.setBaseline(prev);
        r.setCurrent(current);
        r.setChangeRate(changeRate);
        r.setPrevChangeRate(prevChangeRate);
        r.setMeanReversion(meanReversion);
        r.setStrategy("threshold");
        r.setDataPoints(dataPoints);
        r.setWarning(dataPoints < 7 ? "数据不足7天, 使用阈值判定, 置信度较低" : null);
        return r;
    }

    private AiDTO.AnomalyResult buildStatistical(List<Double> values, double current,
                                                   double prev, double changeRate,
                                                   double prevChangeRate,
                                                   boolean meanReversion, int dataPoints) {
        List<Double> sorted = new ArrayList<>(values.subList(0, values.size() - 1));
        Collections.sort(sorted);
        int trim = Math.max(1, sorted.size() / 10);
        List<Double> trimmed = sorted.subList(trim, sorted.size() - trim);

        double baseline = trimmed.stream().mapToDouble(Double::doubleValue).average().orElse(prev);
        double sigma = Math.sqrt(trimmed.stream()
                .mapToDouble(v -> Math.pow(v - baseline, 2)).average().orElse(1.0));
        if (sigma == 0) sigma = 1.0;

        double deviation = (current - baseline) / sigma;
        double prevDeviation = (prev - baseline) / sigma;

        boolean statMeanReversion = Math.abs(prevDeviation) > 2
                && Math.signum(deviation) != Math.signum(prevDeviation);

        boolean isAnomaly = Math.abs(deviation) > 2 && !statMeanReversion;
        String type = deviation > 0 ? "spike" : "dip";
        double confidence = Math.abs(deviation) > 3 ? 0.95 : (Math.abs(deviation) > 2 ? 0.80 : 0.5);

        AiDTO.AnomalyResult r = new AiDTO.AnomalyResult();
        r.setAnomaly(isAnomaly);
        r.setType(type);
        r.setSignificance(Math.abs(deviation));
        r.setConfidence(confidence);
        r.setBaseline(baseline);
        r.setCurrent(current);
        r.setChangeRate(changeRate);
        r.setPrevChangeRate(prevChangeRate);
        r.setMeanReversion(statMeanReversion);
        r.setStrategy("statistical");
        r.setDataPoints(dataPoints);
        r.setWarning(null);
        return r;
    }

    private AiDTO.AnomalyResult buildNoData(String metricCode) {
        AiDTO.AnomalyResult r = new AiDTO.AnomalyResult();
        r.setAnomaly(false);
        r.setType("none");
        r.setStrategy("none");
        r.setDataPoints(0);
        r.setWarning("指标 " + metricCode + " 无数据");
        return r;
    }
}
