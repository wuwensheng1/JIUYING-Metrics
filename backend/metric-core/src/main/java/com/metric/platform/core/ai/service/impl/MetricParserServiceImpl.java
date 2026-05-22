package com.metric.platform.core.ai.service.impl;

import com.metric.platform.core.ai.dto.AiDTO;
import com.metric.platform.core.ai.service.MetricParserService;
import com.metric.platform.core.ai.service.SchemaMapperService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class MetricParserServiceImpl implements MetricParserService {

    private final JdbcTemplate jdbcTemplate;
    private final SchemaMapperService schemaMapperService;

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    private static final Set<String> ALLOWED_DIMENSIONS = Set.of(
            "business_domain", "dimension_type", "dimension_value",
            "metric_code", "metric_name", "stat_date");

    private static final Pattern MOM_PATTERN = Pattern.compile(
            "(.+?)(?:的|的)?环比(?:变化|增长|下降|减少|增幅|降幅)?");
    private static final Pattern YOY_PATTERN = Pattern.compile(
            "(.+?)(?:的|的)?同比(?:变化|增长|下降|减少|增幅|降幅)?");
    private static final Pattern TOP_N_PATTERN = Pattern.compile(
            "([前top]+\\s*\\d+|top\\s*\\d+|前\\d+)(?:名|个|位)?(.+?)(?:排名|排行|列表|是)");
    private static final Pattern TOP_N_PATTERN2 = Pattern.compile(
            "(.+?)(?:排名|排行)(?:前\\s*)(\\d+)");
    private static final Pattern TREND_PATTERN = Pattern.compile(
            "(.+?)(?:的|的)?(?:趋势|变化趋势|走势)");
    private static final Pattern COMPARE_PATTERN = Pattern.compile(
            "(?:按|按照|分)(.+?)(?:对比|比较|分析)(.+?)(?:的|的)?(?:指标|数据|值)?");

    @Override
    public AiDTO.Nl2SqlResponse parseAndQuery(String question) {
        Matcher momMatcher = MOM_PATTERN.matcher(question);
        if (momMatcher.find()) {
            String originalName = momMatcher.group(1).trim();
            String mappedName = schemaMapperService.rewriteQuery(originalName);
            return parseMomQuery(originalName, mappedName);
        }

        Matcher yoyMatcher = YOY_PATTERN.matcher(question);
        if (yoyMatcher.find()) {
            String originalName = yoyMatcher.group(1).trim();
            String mappedName = schemaMapperService.rewriteQuery(originalName);
            return parseYoyQuery(originalName, mappedName);
        }

        Matcher topNMatcher = TOP_N_PATTERN.matcher(question);
        if (topNMatcher.find()) {
            int n = extractN(topNMatcher.group(1));
            String originalMetric = topNMatcher.group(2).trim();
            String mappedMetric = schemaMapperService.rewriteQuery(originalMetric);
            return parseTopNQuery(originalMetric, mappedMetric, n);
        }

        Matcher topNMatcher2 = TOP_N_PATTERN2.matcher(question);
        if (topNMatcher2.find()) {
            String originalMetric = topNMatcher2.group(1).trim();
            String mappedMetric = schemaMapperService.rewriteQuery(originalMetric);
            int n = Integer.parseInt(topNMatcher2.group(2));
            return parseTopNQuery(originalMetric, mappedMetric, n);
        }

        Matcher trendMatcher = TREND_PATTERN.matcher(question);
        if (trendMatcher.find()) {
            String originalName = trendMatcher.group(1).trim();
            String mappedName = schemaMapperService.rewriteQuery(originalName);
            return parseTrendQuery(originalName, mappedName);
        }

        Matcher compareMatcher = COMPARE_PATTERN.matcher(question);
        if (compareMatcher.find()) {
            String dimension = compareMatcher.group(1).trim();
            String originalName = compareMatcher.group(2).trim();
            String mappedName = schemaMapperService.rewriteQuery(originalName);
            return parseCompareQuery(dimension, originalName, mappedName);
        }

        return buildUnmatchedResponse(question);
    }

    @Override
    public boolean canParse(String question) {
        return MOM_PATTERN.matcher(question).find()
                || YOY_PATTERN.matcher(question).find()
                || TOP_N_PATTERN.matcher(question).find()
                || TOP_N_PATTERN2.matcher(question).find()
                || TREND_PATTERN.matcher(question).find()
                || COMPARE_PATTERN.matcher(question).find();
    }

    @Override
    public List<String> getSupportedPatterns() {
        return List.of(
                "环比分析: 'XX的环比变化'",
                "同比分析: 'XX的同比变化'",
                "Top N: '前N名XX' / 'XX排名前N'",
                "趋势分析: 'XX的趋势'",
                "对比分析: '按XX对比YY'"
        );
    }

    private AiDTO.Nl2SqlResponse parseMomQuery(String originalName, String mappedName) {
        String today = LocalDate.now().format(DATE_FMT);
        String yesterday = LocalDate.now().minusDays(1).format(DATE_FMT);

        String sql = "SELECT metric_name, stat_date, metric_value, mom_change " +
                "FROM metric_value_daily " +
                "WHERE (metric_name LIKE CONCAT('%', ?, '%') OR metric_code LIKE CONCAT('%', ?, '%')) " +
                "AND stat_date IN (?, ?) " +
                "ORDER BY stat_date DESC LIMIT 10";

        return executeLocalQuery(sql, new Object[]{originalName, mappedName, today, yesterday},
                "环比分析: " + originalName,
                List.of("意图识别(环比)", "SQL生成", "查询执行", "结果解读"));
    }

    private AiDTO.Nl2SqlResponse parseYoyQuery(String originalName, String mappedName) {
        String thisYear = LocalDate.now().format(DATE_FMT);
        String lastYear = LocalDate.now().minusYears(1).format(DATE_FMT);

        String sql = "SELECT metric_name, stat_date, metric_value, yoy_change " +
                "FROM metric_value_daily " +
                "WHERE (metric_name LIKE CONCAT('%', ?, '%') OR metric_code LIKE CONCAT('%', ?, '%')) " +
                "AND stat_date IN (?, ?) " +
                "ORDER BY stat_date DESC LIMIT 10";

        return executeLocalQuery(sql, new Object[]{originalName, mappedName, thisYear, lastYear},
                "同比分析: " + originalName,
                List.of("意图识别(同比)", "SQL生成", "查询执行", "结果解读"));
    }

    private AiDTO.Nl2SqlResponse parseTopNQuery(String originalName, String mappedName, int n) {
        int safeN = Math.max(1, Math.min(n, 1000));

        String sql = "SELECT business_domain, metric_name, metric_value " +
                "FROM metric_value_daily " +
                "WHERE (metric_name LIKE CONCAT('%', ?, '%') OR metric_code LIKE CONCAT('%', ?, '%')) " +
                "AND stat_date = (SELECT MAX(stat_date) FROM metric_value_daily) " +
                "ORDER BY metric_value DESC LIMIT " + safeN;

        return executeLocalQuery(sql, new Object[]{originalName, mappedName},
                String.format("Top %d: %s", safeN, originalName),
                List.of("意图识别(TopN)", "SQL生成", "查询执行", "结果解读"));
    }

    private AiDTO.Nl2SqlResponse parseTrendQuery(String originalName, String mappedName) {
        String startDate = LocalDate.now().minusDays(30).format(DATE_FMT);

        String sql = "SELECT stat_date, metric_name, SUM(metric_value) AS metric_value " +
                "FROM metric_value_daily " +
                "WHERE (metric_name LIKE CONCAT('%', ?, '%') OR metric_code LIKE CONCAT('%', ?, '%')) " +
                "AND stat_date >= ? " +
                "GROUP BY stat_date, metric_name " +
                "ORDER BY stat_date ASC LIMIT 100";

        return executeLocalQuery(sql, new Object[]{originalName, mappedName, startDate},
                "趋势分析: " + originalName,
                List.of("意图识别(趋势)", "SQL生成", "查询执行", "结果解读"));
    }

    private AiDTO.Nl2SqlResponse parseCompareQuery(String dimension, String originalName, String mappedName) {
        String safeDimension = validateDimension(dimension);

        String sql = "SELECT " + safeDimension + ", metric_name, SUM(metric_value) AS metric_value, AVG(mom_change) AS mom_change " +
                "FROM metric_value_daily " +
                "WHERE (metric_name LIKE CONCAT('%', ?, '%') OR metric_code LIKE CONCAT('%', ?, '%')) " +
                "AND stat_date = (SELECT MAX(stat_date) FROM metric_value_daily) " +
                "GROUP BY " + safeDimension + ", metric_name " +
                "ORDER BY metric_value DESC LIMIT 50";

        return executeLocalQuery(sql, new Object[]{originalName, mappedName},
                String.format("对比分析: 按%s对比%s", dimension, originalName),
                List.of("意图识别(对比)", "SQL生成", "查询执行", "结果解读"));
    }

    private AiDTO.Nl2SqlResponse executeLocalQuery(String sql, Object[] params, String intent, List<String> steps) {
        AiDTO.Nl2SqlResponse response = new AiDTO.Nl2SqlResponse();
        response.setIntent(intent);
        response.setSteps(steps);
        response.setSql(sql);
        response.setQueryState("SUCCESS");

        try {
            List<Map<String, Object>> results = jdbcTemplate.queryForList(sql, params);
            response.setResult(results);
            if (!results.isEmpty()) {
                response.setColumns(new ArrayList<>(results.get(0).keySet()));
            }
            response.setInterpretation(String.format("查询到 %d 条数据", results.size()));
        } catch (Exception e) {
            log.error("Local query execution failed", e);
            response.setQueryState("FAILED");
            response.setInterpretation("查询执行失败，请稍后重试");
        }

        return response;
    }

    private String validateDimension(String dimension) {
        if (!ALLOWED_DIMENSIONS.contains(dimension)) {
            throw new IllegalArgumentException("非法维度字段: " + dimension);
        }
        return dimension;
    }

    private int extractN(String nStr) {
        Matcher m = Pattern.compile("\\d+").matcher(nStr);
        return m.find() ? Integer.parseInt(m.group()) : 5;
    }

    private AiDTO.Nl2SqlResponse buildUnmatchedResponse(String question) {
        AiDTO.Nl2SqlResponse response = new AiDTO.Nl2SqlResponse();
        response.setIntent(question);
        response.setQueryState("UNMATCHED");
        response.setInterpretation("无法识别该问题的意图，请尝试更具体的提问方式，例如：'XX的环比变化'、'前10名XX'、'XX的趋势'");
        response.setSteps(List.of("意图识别(未匹配)"));
        response.setResult(Collections.emptyList());
        return response;
    }
}
