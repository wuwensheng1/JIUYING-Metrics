package com.metric.platform.core.semantic.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.util.AESUtil;
import com.metric.platform.core.ai.service.SuperSonicProxyService;
import com.metric.platform.core.config.service.ConfigService;
import com.metric.platform.infra.persistence.mapper.DataSourceMapper;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import com.metric.platform.infra.persistence.mapper.MetricDimensionMapper;
import com.metric.platform.infra.persistence.mapper.MetricTagMapper;
import com.metric.platform.infra.persistence.mapper.SemanticSyncLogMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.Map;

@ExtendWith(MockitoExtension.class)
class SemanticSyncServiceImplTest {

    @Mock
    private SuperSonicProxyService superSonicProxy;

    @Mock
    private MetricDefinitionMapper metricDefinitionMapper;

    @Mock
    private MetricDimensionMapper metricDimensionMapper;

    @Mock
    private MetricTagMapper metricTagMapper;

    @Mock
    private DataSourceMapper dataSourceMapper;

    @Mock
    private SemanticSyncLogMapper semanticSyncLogMapper;

    @Mock
    private ConfigService configService;

    private SemanticSyncServiceImpl semanticSyncService;

    @BeforeEach
    void setUp() {
        semanticSyncService = new SemanticSyncServiceImpl(
                superSonicProxy, metricDefinitionMapper, metricDimensionMapper,
                metricTagMapper, dataSourceMapper, semanticSyncLogMapper,
                configService, new ObjectMapper(), new AESUtil("TestSecretKey12345678901234567890"));
    }

    @Test
    void syncAll_whenDisabled_doesNothing() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(false);

        semanticSyncService.syncAll();

        Mockito.verify(metricDefinitionMapper, Mockito.never()).selectList(Mockito.any());
    }

    @Test
    void getSyncStatus_returnsStatusMap() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(true);
        Mockito.when(superSonicProxy.getBaseUrl()).thenReturn("http://localhost:9080");
        Mockito.when(superSonicProxy.getAgentId()).thenReturn(1L);
        Mockito.when(metricDefinitionMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(10L);
        Mockito.when(metricDimensionMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(5L);
        Mockito.when(metricTagMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(3L);
        Mockito.when(semanticSyncLogMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(8L);

        Map<String, Object> status = semanticSyncService.getSyncStatus();

        Assertions.assertTrue((Boolean) status.get("enabled"));
        Assertions.assertEquals(10L, status.get("localMetricCount"));
        Assertions.assertEquals(5L, status.get("localDimensionCount"));
    }

    @Test
    void syncMetric_whenDisabled_doesNothing() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(false);

        semanticSyncService.syncMetric(1L, "create");

        Mockito.verify(metricDefinitionMapper, Mockito.never()).selectById(Mockito.any());
    }

    @Test
    void syncAll_withTypeMetrics_syncsMetricsOnly() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(true);
        Mockito.when(metricDefinitionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        semanticSyncService.syncAll("metrics");

        Mockito.verify(metricDefinitionMapper).selectList(Mockito.any(LambdaQueryWrapper.class));
        Mockito.verify(metricDimensionMapper, Mockito.never()).selectList(Mockito.any());
    }
}
