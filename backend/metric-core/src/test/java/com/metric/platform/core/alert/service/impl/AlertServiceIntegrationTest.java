package com.metric.platform.core.alert.service.impl;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.service.RedisService;
import com.metric.platform.core.alert.dto.AlertDTO;
import com.metric.platform.core.alert.dto.AlertStatisticsDTO;
import com.metric.platform.core.alert.service.AlertService;
import com.metric.platform.core.ai.service.QueryGatewayService;
import com.metric.platform.core.notification.service.AlertNotificationService;
import com.metric.platform.infra.persistence.entity.AlertHistory;
import com.metric.platform.infra.persistence.entity.AlertRule;
import com.metric.platform.infra.persistence.mapper.AlertHistoryMapper;
import com.metric.platform.infra.persistence.mapper.AlertRuleMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.jdbc.Sql;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(classes = com.metric.platform.TestApplication.class)
@ActiveProfiles("test")
@Sql(scripts = "/schema-integration-test.sql")
class AlertServiceIntegrationTest {

    @Autowired
    private AlertService alertService;

    @Autowired
    private AlertRuleMapper alertRuleMapper;

    @Autowired
    private AlertHistoryMapper alertHistoryMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockBean
    private RedisService redisService;

    @MockBean
    private RedisTemplate<String, Object> redisTemplate;

    @MockBean
    private QueryGatewayService queryGatewayService;

    @MockBean
    private AlertNotificationService alertNotificationService;

    @BeforeEach
    void cleanUp() {
        jdbcTemplate.execute("DELETE FROM alert_history");
        jdbcTemplate.execute("DELETE FROM alert_rule");
        jdbcTemplate.execute("DELETE FROM metric_value_daily");
    }

    @Test
    void createRule_shouldPersistToDatabase() {
        AlertDTO.CreateRequest request = new AlertDTO.CreateRequest();
        request.setRuleName("高营收告警");
        request.setMetricId(1L);
        request.setMetricName("revenue");
        request.setConditionType("threshold");
        request.setOperator(">");
        request.setThreshold(new BigDecimal("10000"));
        request.setLevel("warning");
        request.setNotifyMethod("dingtalk");
        request.setNotifyUsers("admin");

        alertService.createRule(request);

        PageResult<AlertDTO.AlertRuleDTO> result = alertService.listRules(1, 20);
        assertEquals(1, result.getTotal());
        assertEquals("高营收告警", result.getRecords().get(0).getRuleName());
        assertEquals("revenue", result.getRecords().get(0).getMetricName());
        assertEquals(">", result.getRecords().get(0).getOperator());
        assertEquals(0, new BigDecimal("10000").compareTo(result.getRecords().get(0).getThreshold()));
        assertEquals("warning", result.getRecords().get(0).getLevel());
    }

    @Test
    void createRule_defaultStatus_shouldBeEnabled() {
        AlertDTO.CreateRequest request = new AlertDTO.CreateRequest();
        request.setRuleName("默认状态测试");
        request.setMetricId(1L);
        request.setMetricName("cost");
        request.setConditionType("threshold");
        request.setOperator(">=");
        request.setThreshold(new BigDecimal("5000"));
        request.setLevel("critical");

        alertService.createRule(request);

        PageResult<AlertDTO.AlertRuleDTO> result = alertService.listRules(1, 20);
        assertEquals("enabled", result.getRecords().get(0).getStatus());
    }

    @Test
    void updateRule_shouldPersistChanges() {
        AlertRule rule = new AlertRule();
        rule.setRuleName("原始规则");
        rule.setMetricId(1L);
        rule.setMetricName("revenue");
        rule.setConditionType("threshold");
        rule.setOperator(">");
        rule.setThreshold(new BigDecimal("10000"));
        rule.setLevel("warning");
        rule.setStatus("enabled");
        alertRuleMapper.insert(rule);

        AlertDTO.UpdateRequest update = new AlertDTO.UpdateRequest();
        update.setRuleName("更新规则");
        update.setMetricId(1L);
        update.setMetricName("revenue");
        update.setConditionType("threshold");
        update.setOperator(">=");
        update.setThreshold(new BigDecimal("20000"));
        update.setLevel("critical");

        alertService.updateRule(rule.getId(), update);

        AlertRule updated = alertRuleMapper.selectById(rule.getId());
        assertEquals("更新规则", updated.getRuleName());
        assertEquals(">=", updated.getOperator());
        assertEquals(0, new BigDecimal("20000").compareTo(updated.getThreshold()));
        assertEquals("critical", updated.getLevel());
    }

    @Test
    void updateRule_notFound_shouldThrow404() {
        AlertDTO.UpdateRequest update = new AlertDTO.UpdateRequest();
        update.setRuleName("不存在");
        update.setMetricId(1L);
        update.setConditionType("threshold");
        update.setOperator(">");
        update.setThreshold(new BigDecimal("100"));
        update.setLevel("warning");

        Exception ex = assertThrows(Exception.class, () -> alertService.updateRule(99999L, update));
        assertTrue(ex.getMessage().contains("告警规则不存在") || ex.getMessage().contains("404"));
    }

    @Test
    void deleteRule_shouldLogicallyDelete() {
        AlertRule rule = new AlertRule();
        rule.setRuleName("待删除规则");
        rule.setMetricId(1L);
        rule.setMetricName("revenue");
        rule.setConditionType("threshold");
        rule.setOperator(">");
        rule.setThreshold(new BigDecimal("10000"));
        rule.setLevel("warning");
        rule.setStatus("enabled");
        alertRuleMapper.insert(rule);

        alertService.deleteRule(rule.getId());

        AlertRule deleted = alertRuleMapper.selectById(rule.getId());
        assertNull(deleted);
    }

    @Test
    void deleteRule_notFound_shouldThrow404() {
        Exception ex = assertThrows(Exception.class, () -> alertService.deleteRule(99999L));
        assertTrue(ex.getMessage().contains("告警规则不存在") || ex.getMessage().contains("404"));
    }

    @Test
    void listRules_shouldReturnPagedResults() {
        for (int i = 1; i <= 5; i++) {
            AlertRule rule = new AlertRule();
            rule.setRuleName("规则_" + i);
            rule.setMetricId((long) i);
            rule.setMetricName("metric_" + i);
            rule.setConditionType("threshold");
            rule.setOperator(">");
            rule.setThreshold(new BigDecimal("100"));
            rule.setLevel("warning");
            rule.setStatus("enabled");
            alertRuleMapper.insert(rule);
        }

        PageResult<AlertDTO.AlertRuleDTO> page1 = alertService.listRules(1, 3);
        assertEquals(5, page1.getTotal());
        assertEquals(3, page1.getRecords().size());

        PageResult<AlertDTO.AlertRuleDTO> page2 = alertService.listRules(2, 3);
        assertEquals(2, page2.getRecords().size());
    }

    @Test
    void listHistory_shouldReturnFilteredResults() {
        AlertRule rule = new AlertRule();
        rule.setRuleName("历史测试规则");
        rule.setMetricId(1L);
        rule.setMetricName("revenue");
        rule.setConditionType("threshold");
        rule.setOperator(">");
        rule.setThreshold(new BigDecimal("10000"));
        rule.setLevel("warning");
        rule.setStatus("enabled");
        alertRuleMapper.insert(rule);

        AlertHistory h1 = new AlertHistory();
        h1.setRuleId(rule.getId());
        h1.setRuleName("历史测试规则");
        h1.setMetricName("revenue");
        h1.setAlertValue(new BigDecimal("12000"));
        h1.setThreshold(new BigDecimal("10000"));
        h1.setLevel("warning");
        h1.setStatus("unhandled");
        h1.setAlertTime(LocalDateTime.now());
        alertHistoryMapper.insert(h1);

        AlertHistory h2 = new AlertHistory();
        h2.setRuleId(rule.getId());
        h2.setRuleName("历史测试规则");
        h2.setMetricName("revenue");
        h2.setAlertValue(new BigDecimal("15000"));
        h2.setThreshold(new BigDecimal("10000"));
        h2.setLevel("critical");
        h2.setStatus("resolved");
        h2.setAlertTime(LocalDateTime.now());
        alertHistoryMapper.insert(h2);

        AlertDTO.HistoryQueryRequest queryAll = new AlertDTO.HistoryQueryRequest();
        queryAll.setPage(1);
        queryAll.setSize(20);
        PageResult<AlertDTO.AlertHistoryDTO> allResults = alertService.listHistory(queryAll);
        assertEquals(2, allResults.getTotal());

        AlertDTO.HistoryQueryRequest queryWarning = new AlertDTO.HistoryQueryRequest();
        queryWarning.setLevel("warning");
        queryWarning.setPage(1);
        queryWarning.setSize(20);
        PageResult<AlertDTO.AlertHistoryDTO> warningResults = alertService.listHistory(queryWarning);
        assertEquals(1, warningResults.getTotal());
        assertEquals("warning", warningResults.getRecords().get(0).getLevel());

        AlertDTO.HistoryQueryRequest queryUnhandled = new AlertDTO.HistoryQueryRequest();
        queryUnhandled.setStatus("unhandled");
        queryUnhandled.setPage(1);
        queryUnhandled.setSize(20);
        PageResult<AlertDTO.AlertHistoryDTO> unhandledResults = alertService.listHistory(queryUnhandled);
        assertEquals(1, unhandledResults.getTotal());
        assertEquals("unhandled", unhandledResults.getRecords().get(0).getStatus());
    }

    @Test
    void handleAlert_shouldUpdateStatus() {
        AlertHistory history = new AlertHistory();
        history.setRuleId(1L);
        history.setRuleName("处理测试规则");
        history.setMetricName("revenue");
        history.setAlertValue(new BigDecimal("12000"));
        history.setThreshold(new BigDecimal("10000"));
        history.setLevel("warning");
        history.setStatus("unhandled");
        history.setAlertTime(LocalDateTime.now());
        alertHistoryMapper.insert(history);

        AlertDTO.HandleRequest request = new AlertDTO.HandleRequest();
        request.setStatus("resolved");
        request.setHandler("admin");
        request.setHandleNote("已修复");

        alertService.handleAlert(history.getId(), request);

        AlertHistory updated = alertHistoryMapper.selectById(history.getId());
        assertEquals("resolved", updated.getStatus());
        assertEquals("admin", updated.getHandler());
        assertEquals("已修复", updated.getHandleNote());
        assertNotNull(updated.getHandleTime());
    }

    @Test
    void handleAlert_notFound_shouldThrow404() {
        AlertDTO.HandleRequest request = new AlertDTO.HandleRequest();
        request.setStatus("resolved");
        request.setHandler("admin");

        Exception ex = assertThrows(Exception.class, () -> alertService.handleAlert(99999L, request));
        assertTrue(ex.getMessage().contains("告警记录不存在") || ex.getMessage().contains("404"));
    }

    @Test
    void getAlertStatistics_shouldReturnCorrectCounts() {
        AlertHistory h1 = new AlertHistory();
        h1.setRuleId(1L);
        h1.setMetricName("revenue");
        h1.setLevel("warning");
        h1.setStatus("unhandled");
        h1.setAlertTime(LocalDateTime.now());
        alertHistoryMapper.insert(h1);

        AlertHistory h2 = new AlertHistory();
        h2.setRuleId(2L);
        h2.setMetricName("cost");
        h2.setLevel("critical");
        h2.setStatus("unhandled");
        h2.setAlertTime(LocalDateTime.now());
        alertHistoryMapper.insert(h2);

        AlertHistory h3 = new AlertHistory();
        h3.setRuleId(3L);
        h3.setMetricName("latency");
        h3.setLevel("warning");
        h3.setStatus("resolved");
        h3.setAlertTime(LocalDateTime.now());
        alertHistoryMapper.insert(h3);

        AlertStatisticsDTO stats = alertService.getAlertStatistics();

        assertEquals(3, stats.getTotalAlerts());
        assertEquals(2, stats.getUnhandledCount());
        assertTrue(stats.getLevelStats().containsKey("warning"));
        assertTrue(stats.getLevelStats().containsKey("critical"));
        assertEquals(2L, stats.getLevelStats().get("warning"));
        assertEquals(1L, stats.getLevelStats().get("critical"));
    }

    @Test
    void checkAlerts_operatorGreaterThan_shouldTriggerAlert() {
        AlertRule rule = new AlertRule();
        rule.setRuleName("大于测试");
        rule.setMetricId(1L);
        rule.setMetricName("revenue_check");
        rule.setConditionType("threshold");
        rule.setOperator(">");
        rule.setThreshold(new BigDecimal("100"));
        rule.setLevel("warning");
        rule.setStatus("enabled");
        rule.setNotifyMethod("dingtalk");
        alertRuleMapper.insert(rule);

        jdbcTemplate.update(
                "INSERT INTO metric_value_daily (metric_name, metric_code, metric_value, stat_date) VALUES (?, ?, ?, CURRENT_DATE)",
                "revenue_check", "revenue_check", 150.0);

        int triggered = alertService.checkAlerts();

        assertEquals(1, triggered);
    }

    @Test
    void checkAlerts_conditionNotMet_shouldNotTrigger() {
        AlertRule rule = new AlertRule();
        rule.setRuleName("不触发测试");
        rule.setMetricId(1L);
        rule.setMetricName("revenue_no_trigger");
        rule.setConditionType("threshold");
        rule.setOperator(">");
        rule.setThreshold(new BigDecimal("10000"));
        rule.setLevel("warning");
        rule.setStatus("enabled");
        rule.setNotifyMethod("dingtalk");
        alertRuleMapper.insert(rule);

        jdbcTemplate.update(
                "INSERT INTO metric_value_daily (metric_name, metric_code, metric_value, stat_date) VALUES (?, ?, ?, CURRENT_DATE)",
                "revenue_no_trigger", "revenue_no_trigger", 5000.0);

        int triggered = alertService.checkAlerts();

        assertEquals(0, triggered);
    }

    @Test
    void batchHandleAlerts_shouldUpdateMultipleAlerts() {
        AlertHistory h1 = new AlertHistory();
        h1.setRuleId(1L);
        h1.setMetricName("m1");
        h1.setLevel("warning");
        h1.setStatus("unhandled");
        h1.setAlertTime(LocalDateTime.now());
        alertHistoryMapper.insert(h1);

        AlertHistory h2 = new AlertHistory();
        h2.setRuleId(2L);
        h2.setMetricName("m2");
        h2.setLevel("critical");
        h2.setStatus("unhandled");
        h2.setAlertTime(LocalDateTime.now());
        alertHistoryMapper.insert(h2);

        AlertDTO.BatchHandleRequest request = new AlertDTO.BatchHandleRequest();
        request.setAlertIds(java.util.List.of(h1.getId(), h2.getId()));
        request.setStatus("resolved");
        request.setHandler("admin");
        request.setHandleNote("批量处理");

        alertService.batchHandleAlerts(java.util.List.of(h1.getId(), h2.getId()), request);

        AlertHistory updated1 = alertHistoryMapper.selectById(h1.getId());
        AlertHistory updated2 = alertHistoryMapper.selectById(h2.getId());
        assertEquals("resolved", updated1.getStatus());
        assertEquals("resolved", updated2.getStatus());
        assertEquals("admin", updated1.getHandler());
        assertEquals("admin", updated2.getHandler());
    }
}
