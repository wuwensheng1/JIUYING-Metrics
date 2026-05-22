package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import com.metric.platform.infra.persistence.entity.MetricVersion;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import com.metric.platform.infra.persistence.mapper.MetricVersionMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@ExtendWith(MockitoExtension.class)
class VersionServiceImplTest {

    @Mock
    private MetricVersionMapper metricVersionMapper;

    @Mock
    private MetricDefinitionMapper metricDefinitionMapper;

    private ObjectMapper objectMapper = new ObjectMapper();

    private VersionServiceImpl versionService;

    @BeforeEach
    void setUp() {
        versionService = new VersionServiceImpl(metricVersionMapper, metricDefinitionMapper, objectMapper);
    }

    @Test
    void getVersions_returnsVersionMap() {
        MetricDefinition metric = new MetricDefinition();
        metric.setId(1L);
        metric.setCurrentVersion("2.0");

        MetricVersion v1 = new MetricVersion();
        v1.setId(1L);
        v1.setVersionNumber("1.0");
        v1.setChangeDescription("初始版本");
        v1.setCreatedByName("admin");

        MetricVersion v2 = new MetricVersion();
        v2.setId(2L);
        v2.setVersionNumber("2.0");
        v2.setChangeDescription("更新SQL");
        v2.setCreatedByName("admin");

        Mockito.when(metricVersionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(v2, v1));
        Mockito.when(metricDefinitionMapper.selectById(1L)).thenReturn(metric);

        Map<String, Object> result = versionService.getVersions(1L);

        Assertions.assertEquals(1L, result.get("metricId"));
        Assertions.assertEquals("2.0", result.get("currentVersion"));
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> versions = (List<Map<String, Object>>) result.get("versions");
        Assertions.assertEquals(2, versions.size());
    }

    @Test
    void rollback_metricNotFound_throws404() {
        Mockito.when(metricDefinitionMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> versionService.rollback(999L, 1L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void rollback_versionNotFound_throws404() {
        MetricDefinition metric = new MetricDefinition();
        metric.setId(1L);

        Mockito.when(metricDefinitionMapper.selectById(1L)).thenReturn(metric);
        Mockito.when(metricVersionMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> versionService.rollback(1L, 999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void rollback_versionMismatch_throws400() {
        MetricDefinition metric = new MetricDefinition();
        metric.setId(1L);

        MetricVersion version = new MetricVersion();
        version.setId(2L);
        version.setMetricId(99L);

        Mockito.when(metricDefinitionMapper.selectById(1L)).thenReturn(metric);
        Mockito.when(metricVersionMapper.selectById(2L)).thenReturn(version);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> versionService.rollback(1L, 2L));
        Assertions.assertEquals(400, exception.getCode());
    }

    @Test
    void rollback_success_rollsBackMetric() throws Exception {
        MetricDefinition metric = new MetricDefinition();
        metric.setId(1L);
        metric.setMetricCode("test_metric");
        metric.setMetricName("Old Name");
        metric.setCurrentVersion("2.0");

        Map<String, Object> snapshotData = new HashMap<>();
        snapshotData.put("metricName", "New Name");
        snapshotData.put("sqlQuery", "SELECT 1");
        String snapshotJson = objectMapper.writeValueAsString(snapshotData);

        MetricVersion version = new MetricVersion();
        version.setId(1L);
        version.setMetricId(1L);
        version.setVersionNumber("1.0");
        version.setSnapshotData(snapshotJson);

        Mockito.when(metricDefinitionMapper.selectById(1L)).thenReturn(metric);
        Mockito.when(metricVersionMapper.selectById(1L)).thenReturn(version);
        Mockito.when(metricDefinitionMapper.updateById(Mockito.any(MetricDefinition.class))).thenReturn(1);
        Mockito.when(metricVersionMapper.insert(Mockito.any(MetricVersion.class))).thenReturn(1);

        versionService.rollback(1L, 1L);

        Mockito.verify(metricDefinitionMapper).updateById(Mockito.any(MetricDefinition.class));
    }
}
