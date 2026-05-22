package com.metric.platform.core.quality.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.quality.dto.QualityDTO;
import com.metric.platform.core.quality.dto.QualityStatisticsDTO;
import com.metric.platform.core.quality.service.QualityService;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import com.metric.platform.infra.persistence.entity.QualityDetection;
import com.metric.platform.infra.persistence.entity.QualityRule;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import com.metric.platform.infra.persistence.mapper.QualityDetectionMapper;
import com.metric.platform.infra.persistence.mapper.QualityRuleMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class QualityServiceImpl implements QualityService {

    private static final Set<String> ALLOWED_TABLES = Set.of(
            "metric_value_daily", "metric_data", "dws_metric_daily", "metric_definition"
    );

    private static final Set<String> ALLOWED_COLUMNS = Set.of(
            "metric_code", "metric_value", "stat_date", "metric_name",
            "business_domain", "category", "lifecycle", "data_reliability"
    );

    private static final Pattern SELECT_ONLY_PATTERN = Pattern.compile(
            "^\\s*SELECT\\s+.+\\s+FROM\\s+[a-zA-Z_]+\\s*.*$", Pattern.CASE_INSENSITIVE | Pattern.DOTALL
    );

    private static final Pattern FORBIDDEN_KEYWORDS = Pattern.compile(
            "\\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|EXEC|EXECUTE|GRANT|REVOKE|INTO|LOAD|CALL)\\b",
            Pattern.CASE_INSENSITIVE
    );

    private final QualityRuleMapper qualityRuleMapper;
    private final QualityDetectionMapper qualityDetectionMapper;
    private final MetricDefinitionMapper metricDefinitionMapper;
    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public PageResult<QualityDTO.QualityRuleDTO> listRules(QualityDTO.QueryRequest request) {
        LambdaQueryWrapper<QualityRule> wrapper = new LambdaQueryWrapper<>();

        if (StringUtils.hasText(request.getKeyword())) {
            wrapper.and(w -> w.like(QualityRule::getRuleName, request.getKeyword())
                    .or().like(QualityRule::getMetricName, request.getKeyword()));
        }
        if (StringUtils.hasText(request.getRuleType())) {
            wrapper.eq(QualityRule::getRuleType, request.getRuleType());
        }
        if (StringUtils.hasText(request.getStatus())) {
            wrapper.eq(QualityRule::getStatus, request.getStatus());
        }
        wrapper.orderByDesc(QualityRule::getCreatedAt);

        Page<QualityRule> pageResult = qualityRuleMapper.selectPage(
                new Page<>(request.getPage(), request.getSize()), wrapper);

        List<QualityDTO.QualityRuleDTO> dtos = pageResult.getRecords().stream()
                .map(this::convertRuleToDTO).collect(Collectors.toList());
        return new PageResult<>(dtos, pageResult.getTotal(), request.getPage(), request.getSize());
    }

    @Override
    public QualityDTO.QualityRuleDTO getRuleById(Long id) {
        QualityRule rule = qualityRuleMapper.selectById(id);
        if (rule == null) throw new BusinessException(404, "质量规则不存在");
        return convertRuleToDTO(rule);
    }

    @Override
    @Transactional
    public void createRule(QualityDTO.CreateRequest request) {
        QualityRule rule = new QualityRule();
        rule.setRuleName(request.getRuleName());
        rule.setMetricId(request.getMetricId());
        rule.setMetricName(request.getMetricName());
        rule.setRuleType(request.getRuleType());
        rule.setFrequency(request.getFrequency());
        rule.setStatus(request.getStatus() != null ? request.getStatus() : "enabled");
        rule.setConfig(request.getConfig());
        qualityRuleMapper.insert(rule);
    }

    @Override
    @Transactional
    public void updateRule(Long id, QualityDTO.UpdateRequest request) {
        QualityRule rule = qualityRuleMapper.selectById(id);
        if (rule == null) throw new BusinessException(404, "质量规则不存在");

        if (request.getRuleName() != null) rule.setRuleName(request.getRuleName());
        if (request.getMetricId() != null) rule.setMetricId(request.getMetricId());
        if (request.getMetricName() != null) rule.setMetricName(request.getMetricName());
        if (request.getRuleType() != null) rule.setRuleType(request.getRuleType());
        if (request.getFrequency() != null) rule.setFrequency(request.getFrequency());
        if (request.getStatus() != null) rule.setStatus(request.getStatus());
        if (request.getConfig() != null) rule.setConfig(request.getConfig());
        qualityRuleMapper.updateById(rule);
    }

    @Override
    @Transactional
    public void deleteRule(Long id) {
        QualityRule rule = qualityRuleMapper.selectById(id);
        if (rule == null) throw new BusinessException(404, "质量规则不存在");
        rule.setDeleted(1);
        qualityRuleMapper.updateById(rule);
    }

    @Override
    public PageResult<QualityDTO.QualityDetectionDTO> listDetections(QualityDTO.DetectionQueryRequest request) {
        LambdaQueryWrapper<QualityDetection> wrapper = new LambdaQueryWrapper<>();

        if (request.getRuleId() != null) {
            wrapper.eq(QualityDetection::getRuleId, request.getRuleId());
        }
        if (StringUtils.hasText(request.getResult())) {
            wrapper.eq(QualityDetection::getResult, request.getResult());
        }
        wrapper.orderByDesc(QualityDetection::getDetectTime);

        Page<QualityDetection> pageResult = qualityDetectionMapper.selectPage(
                new Page<>(request.getPage(), request.getSize()), wrapper);

        List<QualityDTO.QualityDetectionDTO> dtos = pageResult.getRecords().stream()
                .map(this::convertDetectionToDTO).collect(Collectors.toList());
        return new PageResult<>(dtos, pageResult.getTotal(), request.getPage(), request.getSize());
    }

    @Override
    @Transactional
    public void runDetection(Long ruleId) {
        QualityRule rule = qualityRuleMapper.selectById(ruleId);
        if (rule == null) throw new BusinessException(404, "质量规则不存在");
        
        executeRule(rule);
    }

    @Override
    @Transactional
    public int runAllEnabledDetections() {
        LambdaQueryWrapper<QualityRule> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(QualityRule::getStatus, "enabled");
        List<QualityRule> enabledRules = qualityRuleMapper.selectList(wrapper);
        
        int passedCount = 0;
        int failedCount = 0;
        
        for (QualityRule rule : enabledRules) {
            try {
                executeRule(rule);
                passedCount++;
            } catch (Exception e) {
                log.warn("执行质量规则失败, ruleId={}, error={}", rule.getId(), e.getMessage());
                failedCount++;
            }
        }
        
        log.info("批量质量检测完成: 通过={}, 失败={}", passedCount, failedCount);
        return passedCount;
    }

    private void executeRule(QualityRule rule) {
        QualityDetection detection = new QualityDetection();
        detection.setRuleId(rule.getId());
        detection.setRuleName(rule.getRuleName());
        detection.setMetricName(rule.getMetricName());
        detection.setDetectTime(LocalDateTime.now());

        String ruleType = rule.getRuleType();
        Map<String, Object> config = parseConfig(rule.getConfig());
        
        try {
            QualityRuleResult result = executeRuleEngine(rule, config);
            detection.setResult(result.isPassed() ? "pass" : "fail");
            detection.setDetail(result.getMessage());
        } catch (Exception e) {
            log.error("执行质量规则异常, ruleId={}", rule.getId(), e);
            detection.setResult("fail");
            detection.setDetail("执行异常: " + e.getClass().getSimpleName());
        }

        qualityDetectionMapper.insert(detection);
    }

    private QualityRuleResult executeRuleEngine(QualityRule rule, Map<String, Object> config) {
        String ruleType = rule.getRuleType();
        
        return switch (ruleType.toLowerCase()) {
            case "not_null" -> checkNotNull(rule.getMetricId(), config);
            case "range_check" -> checkRange(rule.getMetricId(), config);
            case "pattern_match" -> checkPattern(rule.getMetricId(), config);
            case "threshold" -> checkThreshold(rule.getMetricId(), config);
            case "data_completeness" -> checkDataCompleteness(rule.getMetricId(), config);
            case "freshness" -> checkFreshness(rule.getMetricId(), config);
            default -> executeCustomRule(rule, config);
        };
    }

    private QualityRuleResult checkNotNull(Long metricId, Map<String, Object> config) {
        MetricDefinition metric = metricDefinitionMapper.selectById(metricId);
        if (metric == null) {
            return QualityRuleResult.fail("指标不存在");
        }
        
        String sql = "SELECT COUNT(*) as cnt FROM metric_value_daily WHERE metric_code = ? AND metric_value IS NULL";
        Integer nullCount = jdbcTemplate.queryForObject(sql, Integer.class, metric.getMetricCode());
        
        int threshold = config.containsKey("threshold") ? ((Number) config.get("threshold")).intValue() : 0;
        if (nullCount > threshold) {
            return QualityRuleResult.fail(String.format("空值数量(%d)超过阈值(%d)", nullCount, threshold));
        }
        return QualityRuleResult.pass(String.format("空值检查通过, 空值数量=%d", nullCount));
    }

    private QualityRuleResult checkRange(Long metricId, Map<String, Object> config) {
        MetricDefinition metric = metricDefinitionMapper.selectById(metricId);
        if (metric == null) {
            return QualityRuleResult.fail("指标不存在");
        }
        
        double min = config.containsKey("min") ? ((Number) config.get("min")).doubleValue() : Double.MIN_VALUE;
        double max = config.containsKey("max") ? ((Number) config.get("max")).doubleValue() : Double.MAX_VALUE;
        
        String sql = "SELECT COUNT(*) as cnt FROM metric_value_daily WHERE metric_code = ? AND (metric_value < ? OR metric_value > ?)";
        Integer outOfRangeCount = jdbcTemplate.queryForObject(sql, Integer.class, metric.getMetricCode(), min, max);
        
        if (outOfRangeCount > 0) {
            return QualityRuleResult.fail(String.format("发现%d个值超出范围[%.2f, %.2f]", outOfRangeCount, min, max));
        }
        return QualityRuleResult.pass(String.format("范围检查通过, 值在[%.2f, %.2f]范围内", min, max));
    }

    private QualityRuleResult checkPattern(Long metricId, Map<String, Object> config) {
        MetricDefinition metric = metricDefinitionMapper.selectById(metricId);
        if (metric == null) {
            return QualityRuleResult.fail("指标不存在");
        }

        String pattern = config.containsKey("pattern") ? String.valueOf(config.get("pattern")) : null;
        String column = config.containsKey("column") ? String.valueOf(config.get("column")) : "metric_code";

        if (pattern == null) {
            return QualityRuleResult.fail("缺少pattern配置");
        }

        if (!ALLOWED_COLUMNS.contains(column)) {
            return QualityRuleResult.fail("不允许的列名: " + column + ", 允许的列: " + ALLOWED_COLUMNS);
        }

        try {
            java.util.regex.Pattern compiledPattern = java.util.regex.Pattern.compile(pattern);
            String sql = String.format("SELECT %s, COUNT(*) as cnt FROM metric_value_daily WHERE metric_code = ? GROUP BY %s", column, column);
            List<Map<String, Object>> rows = jdbcTemplate.queryForList(sql, metric.getMetricCode());
            int mismatchCount = 0;
            int totalRows = rows.size();
            for (Map<String, Object> row : rows) {
                Object val = row.get(column);
                if (val == null || !compiledPattern.matcher(String.valueOf(val)).matches()) {
                    mismatchCount++;
                }
            }
            if (mismatchCount > 0) {
                return QualityRuleResult.fail(String.format("正则匹配检查失败, %d/%d行不匹配pattern: %s", mismatchCount, totalRows, pattern));
            }
            return QualityRuleResult.pass(String.format("正则匹配检查通过, 共%d行均匹配pattern: %s", totalRows, pattern));
        } catch (Exception e) {
            log.error("正则匹配检查异常", e);
            return QualityRuleResult.fail("正则匹配检查异常: " + e.getMessage());
        }
    }

    private QualityRuleResult checkThreshold(Long metricId, Map<String, Object> config) {
        MetricDefinition metric = metricDefinitionMapper.selectById(metricId);
        if (metric == null) {
            return QualityRuleResult.fail("指标不存在");
        }
        
        double threshold = config.containsKey("threshold") ? ((Number) config.get("threshold")).doubleValue() : 0;
        String operator = config.containsKey("operator") ? String.valueOf(config.get("operator")) : ">";
        
        String sql = "SELECT MAX(metric_value) as max_val FROM metric_value_daily WHERE metric_code = ?";
        Double maxValue = jdbcTemplate.queryForObject(sql, Double.class, metric.getMetricCode());
        
        if (maxValue == null) {
            return QualityRuleResult.fail("未找到指标数据");
        }
        
        boolean breached = switch (operator) {
            case ">" -> maxValue > threshold;
            case ">=" -> maxValue >= threshold;
            case "<" -> maxValue < threshold;
            case "<=" -> maxValue <= threshold;
            default -> false;
        };
        
        if (breached) {
            return QualityRuleResult.fail(String.format("阈值告警: 当前值(%.2f) %s 阈值(%.2f)", maxValue, operator, threshold));
        }
        return QualityRuleResult.pass(String.format("阈值检查通过: 当前值(%.2f) %s 阈值(%.2f)", maxValue, operator, threshold));
    }

    private QualityRuleResult checkDataCompleteness(Long metricId, Map<String, Object> config) {
        MetricDefinition metric = metricDefinitionMapper.selectById(metricId);
        if (metric == null) {
            return QualityRuleResult.fail("指标不存在");
        }
        
        int expectedDays = config.containsKey("expectedDays") ? ((Number) config.get("expectedDays")).intValue() : 7;
        LocalDateTime startDate = LocalDateTime.now().minusDays(expectedDays);
        
        String sql = "SELECT COUNT(DISTINCT stat_date) as cnt FROM metric_value_daily WHERE metric_code = ? AND stat_date >= ?";
        Integer actualDays = jdbcTemplate.queryForObject(sql, Integer.class, metric.getMetricCode(), startDate.toLocalDate().toString());
        
        actualDays = actualDays != null ? actualDays : 0;
        double completeness = (double) actualDays / expectedDays * 100;
        double minCompleteness = config.containsKey("minCompleteness") ? ((Number) config.get("minCompleteness")).doubleValue() : 80;
        
        if (completeness < minCompleteness) {
            return QualityRuleResult.fail(String.format("数据完整率(%.1f%%)低于阈值(%.1f%%)", completeness, minCompleteness));
        }
        return QualityRuleResult.pass(String.format("数据完整率检查通过: %.1f%%", completeness));
    }

    private QualityRuleResult checkFreshness(Long metricId, Map<String, Object> config) {
        MetricDefinition metric = metricDefinitionMapper.selectById(metricId);
        if (metric == null) {
            return QualityRuleResult.fail("指标不存在");
        }
        
        int maxHours = config.containsKey("maxHours") ? ((Number) config.get("maxHours")).intValue() : 24;
        
        String sql = "SELECT MAX(stat_date) as last_date FROM metric_value_daily WHERE metric_code = ?";
        String lastDateStr = jdbcTemplate.queryForObject(sql, String.class, metric.getMetricCode());
        
        if (lastDateStr == null) {
            return QualityRuleResult.fail("未找到指标数据");
        }
        
        LocalDateTime lastDate = LocalDateTime.parse(lastDateStr + "T00:00:00");
        long hoursSinceUpdate = java.time.Duration.between(lastDate, LocalDateTime.now()).toHours();
        
        if (hoursSinceUpdate > maxHours) {
            return QualityRuleResult.fail(String.format("数据过期: 最后更新时间(%s)距现在已超过%d小时", lastDateStr, maxHours));
        }
        return QualityRuleResult.pass(String.format("数据新鲜度检查通过: 最后更新时间(%s), 距现在%d小时", lastDateStr, hoursSinceUpdate));
    }

    private QualityRuleResult executeCustomRule(QualityRule rule, Map<String, Object> config) {
        String customSql = config.containsKey("sql") ? String.valueOf(config.get("sql")) : null;

        if (customSql == null) {
            return QualityRuleResult.fail("自定义规则缺少sql配置");
        }

        String validationError = validateCustomSql(customSql);
        if (validationError != null) {
            log.warn("自定义规则SQL验证失败, ruleId={}: {}", rule.getId(), validationError);
            return QualityRuleResult.fail("SQL安全验证失败: " + validationError);
        }

        try {
            List<Map<String, Object>> results = jdbcTemplate.queryForList(customSql);
            if (results.isEmpty()) {
                return QualityRuleResult.pass("自定义规则执行通过");
            }
            return QualityRuleResult.fail("自定义规则检查失败: " + results.toString());
        } catch (Exception e) {
            log.error("自定义规则执行异常, ruleId={}", rule.getId(), e);
            return QualityRuleResult.fail("自定义规则执行异常: " + e.getClass().getSimpleName());
        }
    }

    private String validateCustomSql(String sql) {
        if (!SELECT_ONLY_PATTERN.matcher(sql).matches()) {
            return "仅允许SELECT查询";
        }
        if (FORBIDDEN_KEYWORDS.matcher(sql).find()) {
            return "SQL包含禁止的关键字";
        }
        if (sql.contains(";") && sql.indexOf(';') < sql.length() - 1) {
            return "不允许多语句执行";
        }
        if (sql.contains("--") || sql.contains("/*") || sql.contains("*/")) {
            return "不允许SQL注释";
        }
        boolean foundAllowedTable = false;
        for (String table : ALLOWED_TABLES) {
            if (sql.toLowerCase().contains(table.toLowerCase())) {
                foundAllowedTable = true;
                break;
            }
        }
        if (!foundAllowedTable) {
            return "SQL必须查询允许的表: " + ALLOWED_TABLES;
        }
        return null;
    }

    private Map<String, Object> parseConfig(String configJson) {
        if (!StringUtils.hasText(configJson)) {
            return Collections.emptyMap();
        }
        try {
            return objectMapper.readValue(configJson, new TypeReference<Map<String, Object>>() {});
        } catch (Exception e) {
            log.warn("解析规则配置失败: {}", e.getMessage());
            return Collections.emptyMap();
        }
    }

    private static class QualityRuleResult {
        private final boolean passed;
        private final String message;
        
        private QualityRuleResult(boolean passed, String message) {
            this.passed = passed;
            this.message = message;
        }
        
        public static QualityRuleResult pass(String message) {
            return new QualityRuleResult(true, message);
        }
        
        public static QualityRuleResult fail(String message) {
            return new QualityRuleResult(false, message);
        }
        
        public boolean isPassed() {
            return passed;
        }
        
        public String getMessage() {
            return message;
        }
    }

    private QualityDTO.QualityRuleDTO convertRuleToDTO(QualityRule rule) {
        QualityDTO.QualityRuleDTO dto = new QualityDTO.QualityRuleDTO();
        dto.setId(rule.getId());
        dto.setRuleName(rule.getRuleName());
        dto.setMetricId(rule.getMetricId());
        dto.setMetricName(rule.getMetricName());
        dto.setRuleType(rule.getRuleType());
        dto.setFrequency(rule.getFrequency());
        dto.setStatus(rule.getStatus());
        dto.setConfig(rule.getConfig());
        dto.setCreatedAt(rule.getCreatedAt());
        dto.setUpdatedAt(rule.getUpdatedAt());
        return dto;
    }

    private QualityDTO.QualityDetectionDTO convertDetectionToDTO(QualityDetection detection) {
        QualityDTO.QualityDetectionDTO dto = new QualityDTO.QualityDetectionDTO();
        dto.setId(detection.getId());
        dto.setRuleId(detection.getRuleId());
        dto.setMetricName(detection.getMetricName());
        dto.setRuleName(detection.getRuleName());
        dto.setResult(detection.getResult());
        dto.setDetail(detection.getDetail());
        dto.setDetectTime(detection.getDetectTime());
        return dto;
    }

    @Override
    public Map<String, Object> checkCompliance(Long metricId) {
        MetricDefinition metric = metricDefinitionMapper.selectById(metricId);
        if (metric == null) {
            throw new BusinessException(404, "指标不存在");
        }

        List<Map<String, String>> issues = new ArrayList<>();
        int totalChecks = 5;
        int passedChecks = 0;

        if (checkNamingConvention(metric.getMetricCode())) {
            passedChecks++;
        } else {
            Map<String, String> issue = new HashMap<>();
            issue.put("type", "naming");
            issue.put("desc", "指标编码 '" + metric.getMetricCode() + "' 不符合命名规范，应使用小写字母和下划线（[a-z_]+）");
            issue.put("severity", "error");
            issues.add(issue);
        }

        if (StringUtils.hasText(metric.getDescription())) {
            passedChecks++;
        } else {
            Map<String, String> issue = new HashMap<>();
            issue.put("type", "description");
            issue.put("desc", "指标缺少口径说明（description）");
            issue.put("severity", "warning");
            issues.add(issue);
        }

        if (checkSqlGroupBy(metric.getSqlCalculate())) {
            passedChecks++;
        } else {
            Map<String, String> issue = new HashMap<>();
            issue.put("type", "sql_calculate");
            issue.put("desc", "SQL计算逻辑缺少必要的 GROUP BY 子句");
            issue.put("severity", "error");
            issues.add(issue);
        }

        if (checkSqlWhereCondition(metric.getSqlQuery())) {
            passedChecks++;
        } else {
            Map<String, String> issue = new HashMap<>();
            issue.put("type", "sql_query");
            issue.put("desc", "SQL查询语句缺少 WHERE 过滤条件");
            issue.put("severity", "warning");
            issues.add(issue);
        }

        if (StringUtils.hasText(metric.getBusinessDomain()) && StringUtils.hasText(metric.getCategory())) {
            passedChecks++;
        } else {
            Map<String, String> issue = new HashMap<>();
            issue.put("type", "metadata");
            issue.put("desc", "指标缺少业务域或分类信息");
            issue.put("severity", "warning");
            issues.add(issue);
        }

        int score = (int) Math.round((double) passedChecks / totalChecks * 100);

        Map<String, Object> result = new HashMap<>();
        result.put("metricId", metricId);
        result.put("metricCode", metric.getMetricCode());
        result.put("metricName", metric.getMetricName());
        result.put("score", score);
        result.put("totalChecks", totalChecks);
        result.put("passedChecks", passedChecks);
        result.put("issues", issues);
        result.put("complianceRate", score + "%");

        return result;
    }

    @Override
    public List<Map<String, Object>> checkCompliance(QualityDTO.ComplianceCheckRequest request) {
        List<Map<String, Object>> results = new ArrayList<>();
        List<Long> metricIds = request.getMetricIds();
        if (metricIds == null || metricIds.isEmpty()) {
            LambdaQueryWrapper<MetricDefinition> wrapper = new LambdaQueryWrapper<>();
            wrapper.eq(MetricDefinition::getDeleted, 0);
            if (StringUtils.hasText(request.getMetricCode())) {
                wrapper.eq(MetricDefinition::getMetricCode, request.getMetricCode());
            }
            List<MetricDefinition> metrics = metricDefinitionMapper.selectList(wrapper);
            metricIds = metrics.stream().map(MetricDefinition::getId).collect(Collectors.toList());
        }
        for (Long metricId : metricIds) {
            try {
                results.add(checkCompliance(metricId));
            } catch (Exception e) {
                log.warn("合规检测失败, metricId={}: {}", metricId, e.getMessage());
            }
        }
        return results;
    }

    @Override
    public List<Map<String, Object>> getQualityTrend(Long metricId, int days) {
        StringBuilder sql = new StringBuilder();
        sql.append("SELECT DATE(detect_time) AS date, ")
           .append("COUNT(*) AS totalChecks, ")
           .append("ROUND(SUM(CASE WHEN result = 'pass' OR result = '通过' THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(*), 0), 2) AS passRate, ")
           .append("SUM(CASE WHEN result != 'pass' AND result != '通过' THEN 1 ELSE 0 END) AS failCount ")
           .append("FROM quality_detection ")
           .append("WHERE detect_time >= DATE_SUB(CURDATE(), INTERVAL ? DAY) ");

        List<Object> params = new ArrayList<>();
        params.add(days);

        if (metricId != null) {
            sql.append("AND rule_id IN (SELECT id FROM quality_rule WHERE metric_id = ? AND deleted = 0) ");
            params.add(metricId);
        }

        sql.append("GROUP BY DATE(detect_time) ORDER BY date ASC");

        List<Map<String, Object>> rows = jdbcTemplate.queryForList(sql.toString(), params.toArray());

        return rows.stream().map(row -> {
            Map<String, Object> item = new HashMap<>();
            item.put("date", String.valueOf(row.get("date")));
            item.put("totalChecks", ((Number) row.get("totalChecks")).longValue());
            item.put("passRate", ((Number) row.get("passRate")).doubleValue());
            item.put("failCount", ((Number) row.get("failCount")).longValue());
            return item;
        }).collect(Collectors.toList());
    }

    private boolean checkNamingConvention(String metricCode) {
        if (!StringUtils.hasText(metricCode)) {
            return false;
        }
        Pattern pattern = Pattern.compile("^[a-z][a-z0-9_]*$");
        return pattern.matcher(metricCode).matches();
    }

    private boolean checkSqlGroupBy(String sqlCalculate) {
        if (!StringUtils.hasText(sqlCalculate)) {
            return false;
        }
        return sqlCalculate.toLowerCase().contains("group by");
    }

    private boolean checkSqlWhereCondition(String sqlQuery) {
        if (!StringUtils.hasText(sqlQuery)) {
            return false;
        }
        return sqlQuery.toLowerCase().contains("where");
    }

    @Override
    public QualityStatisticsDTO getStatistics() {
        QualityStatisticsDTO dto = new QualityStatisticsDTO();

        Long totalRules = qualityRuleMapper.selectCount(new LambdaQueryWrapper<>());
        Long activeRules = qualityRuleMapper.selectCount(
                new LambdaQueryWrapper<QualityRule>().eq(QualityRule::getStatus, "enabled"));
        Long totalDetections = qualityDetectionMapper.selectCount(new LambdaQueryWrapper<>());
        Long passCount = qualityDetectionMapper.selectCount(
                new LambdaQueryWrapper<QualityDetection>().eq(QualityDetection::getResult, "pass"));
        Long failCount = qualityDetectionMapper.selectCount(
                new LambdaQueryWrapper<QualityDetection>().eq(QualityDetection::getResult, "fail"));

        dto.setTotalRules(totalRules.intValue());
        dto.setActiveRules(activeRules.intValue());
        dto.setTotalDetections(totalDetections.intValue());
        dto.setPassCount(passCount.intValue());
        dto.setFailCount(failCount.intValue());
        dto.setComplianceRate(totalDetections > 0
                ? Math.round((double) passCount / totalDetections * 10000) / 100.0
                : 0.0);

        return dto;
    }
}
