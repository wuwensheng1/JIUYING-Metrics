package com.metric.platform.core.metric.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.config.JwtAuthenticationFilter;
import com.metric.platform.common.config.RateLimitFilter;
import com.metric.platform.common.config.SecurityConfig;
import com.metric.platform.common.service.RedisService;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.metric.dto.MetricDTO;
import com.metric.platform.core.metric.service.MetricService;
import com.metric.platform.core.metric.service.VersionService;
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

import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
    controllers = MetricController.class,
    excludeAutoConfiguration = SecurityAutoConfiguration.class,
    excludeFilters = @ComponentScan.Filter(
        type = FilterType.ASSIGNABLE_TYPE,
        classes = {SecurityConfig.class, JwtAuthenticationFilter.class, RateLimitFilter.class}
    )
)
@AutoConfigureMockMvc(addFilters = false)
class MetricControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private MetricService metricService;

    @MockBean
    private VersionService versionService;

    @MockBean
    private RedisService redisService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void listMetrics_returnsPaginatedResults() throws Exception {
        MetricDTO metricDTO = new MetricDTO();
        metricDTO.setId(1L);
        metricDTO.setMetricCode("METRIC_001");
        metricDTO.setMetricName("测试指标");

        PageResult<MetricDTO> pageResult = new PageResult<>(
            Collections.singletonList(metricDTO), 1L, 1, 20);

        when(metricService.listMetrics(any(MetricDTO.QueryRequest.class))).thenReturn(pageResult);

        mockMvc.perform(get("/metrics")
                .param("page", "1")
                .param("size", "20"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data.records").isArray())
            .andExpect(jsonPath("$.data.records[0].id").value(1))
            .andExpect(jsonPath("$.data.total").value(1));
    }

    @Test
    void getMetricById_existingId_returnsMetric() throws Exception {
        MetricDTO metricDTO = new MetricDTO();
        metricDTO.setId(1L);
        metricDTO.setMetricCode("METRIC_001");
        metricDTO.setMetricName("测试指标");

        when(metricService.getMetricById(1L)).thenReturn(metricDTO);
        doNothing().when(metricService).incrementViewCount(1L);

        mockMvc.perform(get("/metrics/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200))
            .andExpect(jsonPath("$.data.id").value(1))
            .andExpect(jsonPath("$.data.metricCode").value("METRIC_001"));
    }

    @Test
    void createMetric_validData_returns200() throws Exception {
        doNothing().when(metricService).createMetric(any(MetricDTO.CreateRequest.class));

        MetricDTO.CreateRequest request = new MetricDTO.CreateRequest();
        request.setMetricCode("METRIC_002");
        request.setMetricName("新指标");
        request.setMetricType("ATOMIC");

        mockMvc.perform(post("/metrics")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(200));
    }
}
