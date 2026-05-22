package com.metric.platform.core.alert.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.alert.dto.AlertDTO;
import com.metric.platform.core.alert.dto.AlertStatisticsDTO;
import com.metric.platform.core.alert.service.AlertService;
import com.metric.platform.core.constants.BusinessConstants;
import com.metric.platform.core.ai.dto.AiDTO;
import com.metric.platform.core.ai.service.QueryGatewayService;
import com.metric.platform.core.metric.mapper.AlertRuleDtoMapper;
import com.metric.platform.core.notification.service.AlertNotificationService;
import com.metric.platform.infra.persistence.entity.AlertHistory;
import com.metric.platform.infra.persistence.entity.AlertRule;
import com.metric.platform.infra.persistence.mapper.AlertHistoryMapper;
import com.metric.platform.infra.persistence.mapper.AlertRuleMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AlertServiceImpl implements AlertService {

    private final AlertRuleMapper alertRuleMapper;
    private final AlertHistoryMapper alertHistoryMapper;
    private final QueryGatewayService queryGatewayService;
    private final JdbcTemplate jdbcTemplate;
    private final AlertNotificationService alertNotificationService;
    private final AlertRuleDtoMapper alertRuleDtoMapper;
    private final ObjectMapper objectMapper = new ObjectMapper();
    
    private static final Map<String, Integer> LEVEL_PRIORITY = Map.of(
            "critical", 4,
            "error", 3,
            "warning", 2,
            "info", 1
    );

    @Override
    public PageResult<AlertDTO.AlertRuleDTO> listRules(int page, int size) {
        LambdaQueryWrapper<AlertRule> wrapper = new LambdaQueryWrapper<>();
        wrapper.orderByDesc(AlertRule::getCreatedAt);

        Page<AlertRule> pageResult = alertRuleMapper.selectPage(
                new Page<>(page, size), wrapper);
        List<AlertDTO.AlertRuleDTO> dtos = pageResult.getRecords().stream()
                .map(this::convertRuleToDTO).collect(Collectors.toList());
        return new PageResult<>(dtos, pageResult.getTotal(), page, size);
    }

    @Override
    @Transactional
    public void createRule(AlertDTO.CreateRequest request) {
        AlertRule rule = new AlertRule();
        rule.setRuleName(request.getRuleName());
        rule.setMetricId(request.getMetricId());
        rule.setMetricName(request.getMetricName());
        rule.setConditionType(request.getConditionType());
        rule.setOperator(request.getOperator());
        rule.setThreshold(request.getThreshold());
        rule.setLevel(request.getLevel());
        rule.setNotifyMethod(request.getNotifyMethod());
        rule.setNotifyUsers(request.getNotifyUsers());
        rule.setStatus(request.getStatus() != null ? request.getStatus() : "enabled");
        rule.setConfig(request.getConfig());
        alertRuleMapper.insert(rule);
    }

    @Override
    @Transactional
    public void updateRule(Long id, AlertDTO.UpdateRequest request) {
        AlertRule rule = alertRuleMapper.selectById(id);
        if (rule == null) throw new BusinessException(404, "告警规则不存在");

        if (request.getRuleName() != null) rule.setRuleName(request.getRuleName());
        if (request.getMetricId() != null) rule.setMetricId(request.getMetricId());
        if (request.getMetricName() != null) rule.setMetricName(request.getMetricName());
        if (request.getConditionType() != null) rule.setConditionType(request.getConditionType());
        if (request.getOperator() != null) rule.setOperator(request.getOperator());
        if (request.getThreshold() != null) rule.setThreshold(request.getThreshold());
        if (request.getLevel() != null) rule.setLevel(request.getLevel());
        if (request.getNotifyMethod() != null) rule.setNotifyMethod(request.getNotifyMethod());
        if (request.getNotifyUsers() != null) rule.setNotifyUsers(request.getNotifyUsers());
        if (request.getStatus() != null) rule.setStatus(request.getStatus());
        if (request.getConfig() != null) rule.setConfig(request.getConfig());
        alertRuleMapper.updateById(rule);
    }

    @Override
    @Transactional
    public void deleteRule(Long id) {
        AlertRule rule = alertRuleMapper.selectById(id);
        if (rule == null) throw new BusinessException(404, "告警规则不存在");
        alertRuleMapper.deleteById(id);
    }

    @Override
    public PageResult<AlertDTO.AlertHistoryDTO> listHistory(AlertDTO.HistoryQueryRequest request) {
        LambdaQueryWrapper<AlertHistory> wrapper = new LambdaQueryWrapper<>();

        if (StringUtils.hasText(request.getStatus())) {
            wrapper.eq(AlertHistory::getStatus, request.getStatus());
        }
        if (StringUtils.hasText(request.getLevel())) {
            wrapper.eq(AlertHistory::getLevel, request.getLevel());
        }
        if (request.getRuleId() != null) {
            wrapper.eq(AlertHistory::getRuleId, request.getRuleId());
        }
        wrapper.orderByDesc(AlertHistory::getAlertTime);

        Page<AlertHistory> pageResult = alertHistoryMapper.selectPage(
                new Page<>(request.getPage(), request.getSize()), wrapper);

        List<AlertDTO.AlertHistoryDTO> dtos = pageResult.getRecords().stream()
                .map(this::convertHistoryToDTO).collect(Collectors.toList());
        return new PageResult<>(dtos, pageResult.getTotal(), request.getPage(), request.getSize());
    }

    @Override
    @Transactional
    public void handleAlert(Long id, AlertDTO.HandleRequest request) {
        AlertHistory history = alertHistoryMapper.selectById(id);
        if (history == null) throw new BusinessException(404, "告警记录不存在");

        history.setStatus(request.getStatus());
        history.setHandler(request.getHandler());
        history.setHandleNote(request.getHandleNote());
        history.setHandleTime(LocalDateTime.now());
        alertHistoryMapper.updateById(history);
    }

    private AlertDTO.AlertRuleDTO convertRuleToDTO(AlertRule rule) {
        return alertRuleDtoMapper.toDTO(rule);
    }

    private AlertDTO.AlertHistoryDTO convertHistoryToDTO(AlertHistory history) {
        AlertDTO.AlertHistoryDTO dto = new AlertDTO.AlertHistoryDTO();
        dto.setId(history.getId());
        dto.setRuleId(history.getRuleId());
        dto.setRuleName(history.getRuleName());
        dto.setMetricName(history.getMetricName());
        dto.setAlertValue(history.getAlertValue());
        dto.setThreshold(history.getThreshold());
        dto.setLevel(history.getLevel());
        dto.setStatus(history.getStatus());
        dto.setHandler(history.getHandler());
        dto.setHandleNote(history.getHandleNote());
        dto.setEscalatedAt(history.getEscalatedAt());
        dto.setAlertTime(history.getAlertTime());
        dto.setHandleTime(history.getHandleTime());
        return dto;
    }

    @Override
    @Transactional
    public int checkAlerts() {
        LambdaQueryWrapper<AlertRule> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(AlertRule::getStatus, "enabled");
        List<AlertRule> enabledRules = alertRuleMapper.selectList(wrapper);

        int triggered = 0;
        for (AlertRule rule : enabledRules) {
            try {
                double currentValue = fetchCurrentMetricValue(rule.getMetricName());
                boolean breached = evaluateCondition(rule.getOperator(), currentValue, rule.getThreshold().doubleValue());

                if (breached) {
                    AlertHistory history = new AlertHistory();
                    history.setRuleId(rule.getId());
                    history.setRuleName(rule.getRuleName());
                    history.setMetricName(rule.getMetricName());
                    history.setAlertValue(BigDecimal.valueOf(currentValue));
                    history.setThreshold(rule.getThreshold());
                    history.setLevel(rule.getLevel());
                    history.setStatus("unhandled");
                    history.setAlertTime(LocalDateTime.now());
                    alertHistoryMapper.insert(history);
                    triggered++;

                    String title = String.format("【%s】指标告警: %s", rule.getLevel(), rule.getRuleName());
                    String content = String.format(
                            "**告警详情**\n\n" +
                            "- 指标名称：%s\n" +
                            "- 当前值：%s\n" +
                            "- 阈值：%s\n" +
                            "- 操作符：%s\n" +
                            "- 告警级别：%s\n" +
                            "- 触发时间：%s\n",
                            rule.getMetricName(),
                            currentValue,
                            rule.getThreshold(),
                            rule.getOperator(),
                            rule.getLevel(),
                            LocalDateTime.now()
                    );

                    List<String> channels = parseNotifyChannels(rule.getNotifyMethod());
                    alertNotificationService.sendAlert(history.getId(), title, content, channels);

                    log.info("Alert triggered: rule={}, metric={}, value={}, threshold={}",
                            rule.getRuleName(), rule.getMetricName(), currentValue, rule.getThreshold());
                }
            } catch (Exception e) {
                log.warn("Failed to check alert rule {}: {}", rule.getId(), e.getMessage());
            }
        }
        return triggered;
    }

    private double fetchCurrentMetricValue(String metricName) {
        if (queryGatewayService.isSuperSonicAvailable()) {
            try {
                AiDTO.Nl2SqlResponse resp = queryGatewayService.query(
                        metricName + "的最新值", null, null);
                if (resp != null && resp.getResult() != null && !resp.getResult().isEmpty()) {
                    Map<String, Object> row = resp.getResult().get(0);
                    for (Object val : row.values()) {
                        if (val instanceof Number) {
                            return ((Number) val).doubleValue();
                        }
                        if (val != null) {
                            try {
                                return Double.parseDouble(val.toString());
                            } catch (NumberFormatException ignored) {
                            }
                        }
                    }
                }
            } catch (Exception e) {
                log.warn("SuperSonic metric value fetch failed, falling back to local DB: {}", e.getMessage());
            }
        }

        try {
            String sql = "SELECT metric_value FROM metric_value_daily " +
                    "WHERE (metric_name = ? OR metric_code = ?) " +
                    "ORDER BY stat_date DESC LIMIT 1";
            Double value = jdbcTemplate.queryForObject(sql, Double.class,
                    metricName, metricName);
            if (value != null) {
                return value;
            }
        } catch (Exception e) {
            log.warn("Local DB metric value fetch failed for '{}': {}", metricName, e.getMessage());
        }

        throw new BusinessException("无法获取指标当前值，SuperSonic 和本地数据库均不可用");
    }

    private boolean evaluateCondition(String operator, double value, double threshold) {
        switch (operator) {
            case ">": return value > threshold;
            case ">=": return value >= threshold;
            case "<": return value < threshold;
            case "<=": return value <= threshold;
            case "==": return value == threshold;
            case "!=": return value != threshold;
            default: return false;
        }
    }

    private List<String> parseNotifyChannels(String notifyMethod) {
        if (!StringUtils.hasText(notifyMethod)) {
            return Arrays.asList("dingtalk");
        }
        return Arrays.stream(notifyMethod.split(","))
                .map(String::trim)
                .map(String::toLowerCase)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public int processAlertEscalation() {
        LambdaQueryWrapper<AlertHistory> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(AlertHistory::getStatus, "unhandled");
        wrapper.orderByDesc(AlertHistory::getAlertTime);
        List<AlertHistory> unhandledAlerts = alertHistoryMapper.selectList(wrapper);

        Set<Long> ruleIds = unhandledAlerts.stream()
                .map(AlertHistory::getRuleId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, AlertRule> ruleCache = new HashMap<>();
        if (!ruleIds.isEmpty()) {
            LambdaQueryWrapper<AlertRule> ruleWrapper = new LambdaQueryWrapper<>();
            ruleWrapper.in(AlertRule::getId, ruleIds);
            alertRuleMapper.selectList(ruleWrapper)
                    .forEach(r -> ruleCache.put(r.getId(), r));
        }

        int escalatedCount = 0;
        for (AlertHistory alert : unhandledAlerts) {
            AlertRule rule = alert.getRuleId() != null ? ruleCache.get(alert.getRuleId()) : null;
            if (shouldEscalate(alert, rule)) {
                escalateAlert(alert, rule);
                escalatedCount++;
            }
        }
        return escalatedCount;
    }

    private boolean shouldEscalate(AlertHistory alert, AlertRule rule) {
        if (rule == null) {
            return false;
        }
        
        Map<String, Object> escalationConfig = parseEscalationConfig(rule.getConfig());
        
        long minutesSinceAlert = Duration.between(alert.getAlertTime(), LocalDateTime.now()).toMinutes();
        int escalationMinutes = escalationConfig.containsKey("escalationMinutes") 
                ? ((Number) escalationConfig.get("escalationMinutes")).intValue() : BusinessConstants.AlertDefaults.ESCALATION_TIMEOUT_MINUTES;
        
        if (minutesSinceAlert >= escalationMinutes) {
            return true;
        }
        
        int maxRetries = escalationConfig.containsKey("maxRetries") 
                ? ((Number) escalationConfig.get("maxRetries")).intValue() : BusinessConstants.AlertDefaults.MAX_RETRY_COUNT;
        
        LambdaQueryWrapper<AlertHistory> countWrapper = new LambdaQueryWrapper<>();
        countWrapper.eq(AlertHistory::getRuleId, alert.getRuleId());
        countWrapper.eq(AlertHistory::getStatus, "unhandled");
        countWrapper.ge(AlertHistory::getAlertTime, LocalDateTime.now().minusHours(1));
        long alertCount = alertHistoryMapper.selectCount(countWrapper);
        
        return alertCount >= maxRetries;
    }

    private void escalateAlert(AlertHistory alert, AlertRule rule) {
        if (rule == null) {
            return;
        }
        
        String currentLevel = alert.getLevel();
        String nextLevel = getNextEscalationLevel(currentLevel);
        
        if (!nextLevel.equals(currentLevel)) {
            alert.setLevel(nextLevel);
            alert.setEscalatedAt(LocalDateTime.now());
            alertHistoryMapper.updateById(alert);
            
            String title = String.format("【%s】告警升级: %s", nextLevel.toUpperCase(), rule.getRuleName());
            String content = String.format(
                    "**告警升级通知**\n\n" +
                    "- 原级别：%s\n" +
                    "- 新级别：%s\n" +
                    "- 指标名称：%s\n" +
                    "- 当前值：%s\n" +
                    "- 阈值：%s\n" +
                    "- 告警时间：%s\n" +
                    "- 升级时间：%s\n",
                    currentLevel.toUpperCase(),
                    nextLevel.toUpperCase(),
                    rule.getMetricName(),
                    alert.getAlertValue(),
                    alert.getThreshold(),
                    alert.getAlertTime(),
                    LocalDateTime.now()
            );
            
            List<String> escalationChannels = getEscalationChannels(nextLevel);
            alertNotificationService.sendAlert(alert.getId(), title, content, escalationChannels);
            
            log.info("Alert escalated: historyId={}, from {} to {}", alert.getId(), currentLevel, nextLevel);
        }
    }

    private String getNextEscalationLevel(String currentLevel) {
        List<String> levels = List.of("info", "warning", "error", "critical");
        int currentIndex = levels.indexOf(currentLevel.toLowerCase());
        if (currentIndex >= 0 && currentIndex < levels.size() - 1) {
            return levels.get(currentIndex + 1);
        }
        return currentLevel;
    }

    private List<String> getEscalationChannels(String level) {
        return switch (level.toLowerCase()) {
            case "critical" -> Arrays.asList("dingtalk", "email", "sms");
            case "error" -> Arrays.asList("dingtalk", "email");
            case "warning" -> List.of("dingtalk");
            default -> List.of("dingtalk");
        };
    }

    @Override
    @Transactional
    public void batchHandleAlerts(List<Long> alertIds, AlertDTO.BatchHandleRequest request) {
        for (Long alertId : alertIds) {
            AlertHistory history = alertHistoryMapper.selectById(alertId);
            if (history != null && "unhandled".equals(history.getStatus())) {
                history.setStatus(request.getStatus());
                history.setHandler(request.getHandler());
                history.setHandleNote(request.getHandleNote());
                history.setHandleTime(LocalDateTime.now());
                alertHistoryMapper.updateById(history);
            }
        }
    }

    @Override
    @Transactional
    public void processEscalation(AlertDTO.EscalationProcessRequest request) {
        AlertHistory history = alertHistoryMapper.selectById(request.getAlertId());
        if (history == null) {
            throw new BusinessException(404, "告警记录不存在");
        }

        if (StringUtils.hasText(request.getEscalateToLevel())) {
            history.setLevel(request.getEscalateToLevel());
        } else {
            history.setLevel(getNextEscalationLevel(history.getLevel()));
        }
        history.setEscalatedAt(LocalDateTime.now());
        alertHistoryMapper.updateById(history);

        AlertRule rule = alertRuleMapper.selectById(history.getRuleId());
        String ruleName = rule != null ? rule.getRuleName() : "";
        String metricName = rule != null ? rule.getMetricName() : "";
        String title = String.format("【%s】告警升级: %s", history.getLevel().toUpperCase(), ruleName);
        String content = String.format(
                "**告警升级通知**\n\n" +
                "- 指标名称：%s\n" +
                "- 当前值：%s\n" +
                "- 阈值：%s\n" +
                "- 新级别：%s\n" +
                "- 升级原因：%s\n" +
                "- 升级时间：%s\n",
                metricName,
                history.getAlertValue(),
                history.getThreshold(),
                history.getLevel().toUpperCase(),
                request.getReason() != null ? request.getReason() : "未填写",
                LocalDateTime.now()
        );

        List<String> channels = getEscalationChannels(history.getLevel());
        alertNotificationService.sendAlert(history.getId(), title, content, channels);
    }

    @Override
    public AlertStatisticsDTO getAlertStatistics() {
        AlertStatisticsDTO dto = new AlertStatisticsDTO();

        Map<String, Long> levelStats = new LinkedHashMap<>();
        List<Map<String, Object>> groupResults = jdbcTemplate.queryForList(
                "SELECT level, COUNT(*) AS cnt FROM alert_history GROUP BY level");
        long totalAlerts = 0;
        for (Map<String, Object> row : groupResults) {
            String level = (String) row.get("level");
            Long cnt = ((Number) row.get("cnt")).longValue();
            if (level != null) {
                levelStats.put(level, cnt);
                totalAlerts += cnt;
            }
        }
        for (String level : LEVEL_PRIORITY.keySet()) {
            levelStats.putIfAbsent(level, 0L);
        }

        LambdaQueryWrapper<AlertHistory> unhandledWrapper = new LambdaQueryWrapper<>();
        unhandledWrapper.eq(AlertHistory::getStatus, "unhandled");
        long unhandledCount = alertHistoryMapper.selectCount(unhandledWrapper);

        LambdaQueryWrapper<AlertHistory> todayWrapper = new LambdaQueryWrapper<>();
        todayWrapper.ge(AlertHistory::getAlertTime, LocalDateTime.now().toLocalDate().atStartOfDay());
        long todayCount = alertHistoryMapper.selectCount(todayWrapper);

        dto.setTotalAlerts(totalAlerts);
        dto.setLevelStats(levelStats);
        dto.setUnhandledCount(unhandledCount);
        dto.setTodayCount(todayCount);

        return dto;
    }

    @Override
    public List<AlertDTO.AlertHistoryDTO> listRecentAlerts(int limit) {
        LambdaQueryWrapper<AlertHistory> wrapper = new LambdaQueryWrapper<>();
        wrapper.orderByDesc(AlertHistory::getAlertTime);
        wrapper.last("LIMIT " + limit);
        
        List<AlertHistory> histories = alertHistoryMapper.selectList(wrapper);
        return histories.stream()
                .map(this::convertHistoryToDTO)
                .collect(Collectors.toList());
    }

    private Map<String, Object> parseEscalationConfig(String configJson) {
        if (!StringUtils.hasText(configJson)) {
            return Collections.emptyMap();
        }
        try {
            return objectMapper.readValue(configJson, new TypeReference<Map<String, Object>>() {});
        } catch (Exception e) {
            log.warn("解析告警配置失败: {}", e.getMessage());
            return Collections.emptyMap();
        }
    }
}
