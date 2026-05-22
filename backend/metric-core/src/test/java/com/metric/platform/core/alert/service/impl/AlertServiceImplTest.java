package com.metric.platform.core.alert.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.alert.dto.AlertDTO;
import com.metric.platform.core.ai.service.QueryGatewayService;
import com.metric.platform.core.notification.service.AlertNotificationService;
import com.metric.platform.infra.persistence.entity.AlertHistory;
import com.metric.platform.infra.persistence.entity.AlertRule;
import com.metric.platform.infra.persistence.mapper.AlertHistoryMapper;
import com.metric.platform.infra.persistence.mapper.AlertRuleMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;
import com.metric.platform.core.metric.mapper.AlertRuleDtoMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseBuilder;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseType;

import javax.sql.DataSource;
import java.math.BigDecimal;
import java.util.List;

@ExtendWith(MockitoExtension.class)
class AlertServiceImplTest {

    @Mock
    private AlertRuleMapper alertRuleMapper;

    @Mock
    private AlertHistoryMapper alertHistoryMapper;

    @Mock
    private AlertNotificationService alertNotificationService;

    @Mock
    private AlertRuleDtoMapper alertRuleDtoMapper;

    private AlertServiceImpl alertService;

    private JdbcTemplate jdbcTemplate;

    private QueryGatewayService queryGatewayService;

    @BeforeEach
    void setUp() {
        DataSource dataSource = new EmbeddedDatabaseBuilder()
                .setType(EmbeddedDatabaseType.H2)
                .addScript("classpath:schema-alert-test.sql")
                .build();
        jdbcTemplate = new JdbcTemplate(dataSource);

        queryGatewayService = new QueryGatewayService() {
            @Override
            public com.metric.platform.core.ai.dto.AiDTO.Nl2SqlResponse query(String question, Long chatId, Long agentId) {
                return null;
            }

            @Override
            public com.metric.platform.core.ai.dto.AiDTO.Nl2SqlResponse query(String question, Long chatId, Long agentId, String dataSourceCode) {
                return null;
            }

            @Override
            public java.util.List<java.util.Map<String, Object>> queryMetricData(String metricCode, String startDate, String endDate, String groupBy) {
                return java.util.Collections.emptyList();
            }

            @Override
            public java.util.List<java.util.Map<String, Object>> queryMetricComparison(String metricCode, String dimension, String startDate, String endDate) {
                return java.util.Collections.emptyList();
            }

            @Override
            public java.util.List<java.util.Map<String, Object>> queryMetricTrend(String metricCode, String months) {
                return java.util.Collections.emptyList();
            }

            @Override
            public boolean isSuperSonicAvailable() {
                return false;
            }
        };
        alertService = new AlertServiceImpl(alertRuleMapper, alertHistoryMapper,
                queryGatewayService, jdbcTemplate, alertNotificationService, alertRuleDtoMapper);
    }

    @Test
    void listRules_returnsRules() {
        AlertRule rule = new AlertRule();
        rule.setId(1L);
        rule.setRuleName("High Revenue Alert");
        rule.setMetricName("revenue");
        rule.setOperator(">");
        rule.setThreshold(new BigDecimal("10000"));
        rule.setLevel("warning");
        rule.setStatus("enabled");

        Page<AlertRule> page = new Page<>(1, 20);
        page.setRecords(List.of(rule));
        page.setTotal(1);

        Mockito.when(alertRuleMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);

        AlertDTO.AlertRuleDTO ruleDTO = new AlertDTO.AlertRuleDTO();
        ruleDTO.setId(1L);
        ruleDTO.setRuleName("High Revenue Alert");
        ruleDTO.setMetricName("revenue");
        ruleDTO.setOperator(">");
        ruleDTO.setThreshold(new BigDecimal("10000"));
        ruleDTO.setLevel("warning");
        ruleDTO.setStatus("enabled");
        Mockito.when(alertRuleDtoMapper.toDTO(Mockito.any(AlertRule.class))).thenReturn(ruleDTO);

        PageResult<AlertDTO.AlertRuleDTO> result = alertService.listRules(1, 20);

        Assertions.assertEquals(1, result.getRecords().size());
        Assertions.assertEquals("High Revenue Alert", result.getRecords().get(0).getRuleName());
        Assertions.assertEquals(1, result.getTotal());
    }

    @Test
    void createRule_success_insertsRule() {
        AlertDTO.CreateRequest request = new AlertDTO.CreateRequest();
        request.setRuleName("New Alert Rule");
        request.setMetricId(1L);
        request.setMetricName("revenue");
        request.setConditionType("threshold");
        request.setOperator(">");
        request.setThreshold(new BigDecimal("5000"));
        request.setLevel("critical");
        request.setNotifyMethod("dingtalk");
        request.setNotifyUsers("admin");

        Mockito.when(alertRuleMapper.insert(Mockito.any(AlertRule.class))).thenReturn(1);

        alertService.createRule(request);

        Mockito.verify(alertRuleMapper).insert(Mockito.any(AlertRule.class));
    }

    @Test
    void deleteRule_success_deletesRule() {
        AlertRule rule = new AlertRule();
        rule.setId(1L);
        rule.setRuleName("Rule to Delete");

        Mockito.when(alertRuleMapper.selectById(1L)).thenReturn(rule);
        Mockito.when(alertRuleMapper.deleteById(1L)).thenReturn(1);

        alertService.deleteRule(1L);

        Mockito.verify(alertRuleMapper).deleteById(1L);
    }

    @Test
    void deleteRule_notFound_throws404() {
        Mockito.when(alertRuleMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> alertService.deleteRule(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void checkAlerts_operatorGreaterThan_triggersAlert() {
        AlertRule rule = createRule(1L, "High Alert", "revenue", ">", new BigDecimal("100"), "warning");
        insertMetricValue("revenue", 150.0);

        Mockito.when(alertRuleMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(rule));
        Mockito.when(alertHistoryMapper.insert(Mockito.any(AlertHistory.class))).thenReturn(1);

        int triggered = alertService.checkAlerts();

        Assertions.assertEquals(1, triggered);
        Mockito.verify(alertHistoryMapper).insert(Mockito.any(AlertHistory.class));
    }

    @Test
    void checkAlerts_operatorGreaterThanOrEqual_triggersAlert() {
        AlertRule rule = createRule(2L, "GTE Alert", "cost", ">=", new BigDecimal("200"), "warning");
        insertMetricValue("cost", 200.0);

        Mockito.when(alertRuleMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(rule));
        Mockito.when(alertHistoryMapper.insert(Mockito.any(AlertHistory.class))).thenReturn(1);

        int triggered = alertService.checkAlerts();

        Assertions.assertEquals(1, triggered);
    }

    @Test
    void checkAlerts_operatorLessThan_triggersAlert() {
        AlertRule rule = createRule(3L, "Low Alert", "uptime", "<", new BigDecimal("99"), "critical");
        insertMetricValue("uptime", 95.0);

        Mockito.when(alertRuleMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(rule));
        Mockito.when(alertHistoryMapper.insert(Mockito.any(AlertHistory.class))).thenReturn(1);

        int triggered = alertService.checkAlerts();

        Assertions.assertEquals(1, triggered);
    }

    @Test
    void checkAlerts_operatorLessThanOrEqual_triggersAlert() {
        AlertRule rule = createRule(4L, "LTE Alert", "latency", "<=", new BigDecimal("50"), "info");
        insertMetricValue("latency", 50.0);

        Mockito.when(alertRuleMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(rule));
        Mockito.when(alertHistoryMapper.insert(Mockito.any(AlertHistory.class))).thenReturn(1);

        int triggered = alertService.checkAlerts();

        Assertions.assertEquals(1, triggered);
    }

    @Test
    void checkAlerts_operatorEqual_triggersAlert() {
        AlertRule rule = createRule(5L, "Equal Alert", "error_count", "==", new BigDecimal("0"), "info");
        insertMetricValue("error_count", 0.0);

        Mockito.when(alertRuleMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(rule));
        Mockito.when(alertHistoryMapper.insert(Mockito.any(AlertHistory.class))).thenReturn(1);

        int triggered = alertService.checkAlerts();

        Assertions.assertEquals(1, triggered);
    }

    @Test
    void checkAlerts_operatorNotEqual_triggersAlert() {
        AlertRule rule = createRule(6L, "NotEqual Alert", "status_code", "!=", new BigDecimal("200"), "warning");
        insertMetricValue("status_code", 500.0);

        Mockito.when(alertRuleMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(rule));
        Mockito.when(alertHistoryMapper.insert(Mockito.any(AlertHistory.class))).thenReturn(1);

        int triggered = alertService.checkAlerts();

        Assertions.assertEquals(1, triggered);
    }

    @Test
    void checkAlerts_conditionNotMet_doesNotTrigger() {
        AlertRule rule = createRule(7L, "No Trigger Alert", "revenue", ">", new BigDecimal("10000"), "warning");
        insertMetricValue("revenue", 5000.0);

        Mockito.when(alertRuleMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(rule));

        int triggered = alertService.checkAlerts();

        Assertions.assertEquals(0, triggered);
        Mockito.verify(alertHistoryMapper, Mockito.never()).insert(Mockito.any(AlertHistory.class));
    }

    @Test
    void handleAlert_success_updatesAlertHistory() {
        AlertHistory history = new AlertHistory();
        history.setId(1L);
        history.setStatus("unhandled");

        AlertDTO.HandleRequest request = new AlertDTO.HandleRequest();
        request.setStatus("resolved");
        request.setHandler("admin");
        request.setHandleNote("Fixed");

        Mockito.when(alertHistoryMapper.selectById(1L)).thenReturn(history);
        Mockito.when(alertHistoryMapper.updateById(Mockito.any(AlertHistory.class))).thenReturn(1);

        alertService.handleAlert(1L, request);

        Mockito.verify(alertHistoryMapper).updateById(Mockito.any(AlertHistory.class));
    }

    @Test
    void handleAlert_notFound_throws404() {
        AlertDTO.HandleRequest request = new AlertDTO.HandleRequest();
        request.setStatus("resolved");
        request.setHandler("admin");
        request.setHandleNote("Fixed");

        Mockito.when(alertHistoryMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> alertService.handleAlert(999L, request));
        Assertions.assertEquals(404, exception.getCode());
    }

    private AlertRule createRule(Long id, String name, String metric, String operator, BigDecimal threshold, String level) {
        AlertRule rule = new AlertRule();
        rule.setId(id);
        rule.setRuleName(name);
        rule.setMetricName(metric);
        rule.setOperator(operator);
        rule.setThreshold(threshold);
        rule.setLevel(level);
        rule.setStatus("enabled");
        rule.setNotifyMethod("dingtalk");
        return rule;
    }

    private void insertMetricValue(String metricName, double value) {
        jdbcTemplate.update(
                "INSERT INTO metric_value_daily (metric_name, metric_code, metric_value, stat_date) VALUES (?, ?, ?, CURRENT_DATE)",
                metricName, metricName, value);
    }
}
