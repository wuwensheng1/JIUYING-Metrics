package com.metric.platform.core.alert.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.config.JwtAuthenticationFilter;
import com.metric.platform.common.config.RateLimitFilter;
import com.metric.platform.common.config.SecurityConfig;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.service.RedisService;
import com.metric.platform.core.alert.dto.AlertDTO;
import com.metric.platform.core.alert.dto.AlertStatisticsDTO;
import com.metric.platform.core.alert.service.AlertService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
    controllers = AlertController.class,
    excludeAutoConfiguration = SecurityAutoConfiguration.class,
    excludeFilters = @ComponentScan.Filter(
        type = FilterType.ASSIGNABLE_TYPE,
        classes = {SecurityConfig.class, JwtAuthenticationFilter.class, RateLimitFilter.class}
    )
)
@AutoConfigureMockMvc(addFilters = false)
class AlertControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AlertService alertService;

    @MockBean
    private RedisService redisService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void listRules_returnsPaginatedResults() throws Exception {
        AlertDTO.AlertRuleDTO ruleDTO = new AlertDTO.AlertRuleDTO();
        ruleDTO.setId(1L);
        ruleDTO.setRuleName("阈值告警");
        ruleDTO.setMetricId(10L);
        ruleDTO.setConditionType("THRESHOLD");
        ruleDTO.setOperator("GT");
        ruleDTO.setThreshold(new BigDecimal("100"));
        ruleDTO.setLevel("HIGH");

        PageResult<AlertDTO.AlertRuleDTO> pageResult = new PageResult<>(
            Collections.singletonList(ruleDTO), 1L, 1, 20);

        when(alertService.listRules(1, 20)).thenReturn(pageResult);

        mockMvc.perform(get("/alert/rules")
                .param("page", "1")
                .param("size", "20"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data.records").isArray())
            .andExpect(jsonPath("$.data.records[0].id").value(1))
            .andExpect(jsonPath("$.data.records[0].ruleName").value("阈值告警"))
            .andExpect(jsonPath("$.data.total").value(1));
    }

    @Test
    void createRule_validData_returns200() throws Exception {
        doNothing().when(alertService).createRule(any(AlertDTO.CreateRequest.class));

        AlertDTO.CreateRequest request = new AlertDTO.CreateRequest();
        request.setRuleName("新告警规则");
        request.setMetricId(10L);
        request.setConditionType("THRESHOLD");
        request.setOperator("GT");
        request.setThreshold(new BigDecimal("100"));
        request.setLevel("HIGH");

        mockMvc.perform(post("/alert/rules")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void updateRule_validData_returns200() throws Exception {
        doNothing().when(alertService).updateRule(any(Long.class), any(AlertDTO.UpdateRequest.class));

        AlertDTO.UpdateRequest request = new AlertDTO.UpdateRequest();
        request.setRuleName("更新告警规则");
        request.setMetricId(10L);
        request.setConditionType("THRESHOLD");
        request.setOperator("GTE");
        request.setThreshold(new BigDecimal("200"));
        request.setLevel("CRITICAL");

        mockMvc.perform(put("/alert/rules/1")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void deleteRule_existingId_returns200() throws Exception {
        doNothing().when(alertService).deleteRule(1L);

        mockMvc.perform(delete("/alert/rules/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void listHistory_returnsPaginatedResults() throws Exception {
        AlertDTO.AlertHistoryDTO historyDTO = new AlertDTO.AlertHistoryDTO();
        historyDTO.setId(1L);
        historyDTO.setRuleId(1L);
        historyDTO.setRuleName("阈值告警");
        historyDTO.setLevel("HIGH");
        historyDTO.setStatus("PENDING");

        PageResult<AlertDTO.AlertHistoryDTO> pageResult = new PageResult<>(
            Collections.singletonList(historyDTO), 1L, 1, 20);

        when(alertService.listHistory(any(AlertDTO.HistoryQueryRequest.class))).thenReturn(pageResult);

        mockMvc.perform(get("/alert/history")
                .param("page", "1")
                .param("size", "20"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data.records").isArray())
            .andExpect(jsonPath("$.data.records[0].id").value(1));
    }

    @Test
    void handleAlert_validData_returns200() throws Exception {
        doNothing().when(alertService).handleAlert(any(Long.class), any(AlertDTO.HandleRequest.class));

        AlertDTO.HandleRequest request = new AlertDTO.HandleRequest();
        request.setStatus("RESOLVED");
        request.setHandleNote("已修复");

        mockMvc.perform(put("/alert/history/1/handle")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void checkAlerts_returnsCount() throws Exception {
        when(alertService.checkAlerts()).thenReturn(3);

        mockMvc.perform(post("/alert/check"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data").value(3));
    }

    @Test
    void getStatistics_returnsStats() throws Exception {
        AlertStatisticsDTO statsDTO = new AlertStatisticsDTO();
        statsDTO.setTotalAlerts(100L);
        statsDTO.setUnhandledCount(20L);
        statsDTO.setTodayCount(5L);
        Map<String, Long> levelStats = new HashMap<>();
        levelStats.put("HIGH", 30L);
        levelStats.put("LOW", 70L);
        statsDTO.setLevelStats(levelStats);

        when(alertService.getAlertStatistics()).thenReturn(statsDTO);

        mockMvc.perform(get("/alert/statistics"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data.totalAlerts").value(100))
            .andExpect(jsonPath("$.data.unhandledCount").value(20));
    }

    @Test
    void listRecentAlerts_returnsList() throws Exception {
        AlertDTO.AlertHistoryDTO recentDTO = new AlertDTO.AlertHistoryDTO();
        recentDTO.setId(1L);
        recentDTO.setRuleName("阈值告警");
        recentDTO.setStatus("PENDING");

        when(alertService.listRecentAlerts(10)).thenReturn(Collections.singletonList(recentDTO));

        mockMvc.perform(get("/alert/recent")
                .param("limit", "10"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data").isArray())
            .andExpect(jsonPath("$.data[0].id").value(1));
    }

    @Test
    void batchHandleAlerts_validData_returns200() throws Exception {
        doNothing().when(alertService).batchHandleAlerts(anyList(), any(AlertDTO.BatchHandleRequest.class));

        AlertDTO.BatchHandleRequest request = new AlertDTO.BatchHandleRequest();
        request.setAlertIds(List.of(1L, 2L, 3L));
        request.setStatus("RESOLVED");
        request.setHandleNote("批量处理");

        mockMvc.perform(post("/alert/history/batch-handle")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void processEscalation_validData_returns200() throws Exception {
        doNothing().when(alertService).processEscalation(any(AlertDTO.EscalationProcessRequest.class));

        AlertDTO.EscalationProcessRequest request = new AlertDTO.EscalationProcessRequest();
        request.setAlertId(1L);
        request.setEscalateToLevel("CRITICAL");
        request.setReason("需要升级处理");

        mockMvc.perform(post("/alert/escalation/process")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }
}
