package com.metric.platform.core.ai.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;

@ExtendWith(MockitoExtension.class)
class SchemaMapperServiceImplTest {

    @Mock
    private MetricDefinitionMapper metricDefinitionMapper;

    @InjectMocks
    private SchemaMapperServiceImpl schemaMapperService;

    @Test
    void rewriteQuery_withBuiltinAlias_rewritesCorrectly() {
        Mockito.when(metricDefinitionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of());

        String result = schemaMapperService.rewriteQuery("销售额的趋势");

        Assertions.assertTrue(result.contains("sales_revenue"));
    }

    @Test
    void rewriteQuery_withNoMatchingAlias_returnsOriginal() {
        Mockito.when(metricDefinitionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of());

        String result = schemaMapperService.rewriteQuery("无匹配的查询");

        Assertions.assertEquals("无匹配的查询", result);
    }

    @Test
    void mapMetricTerm_withKnownTerm_returnsMapping() {
        Mockito.when(metricDefinitionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of());

        Map<String, Object> result = schemaMapperService.mapMetricTerm("销售额");

        Assertions.assertEquals("销售额", result.get("alias"));
        Assertions.assertEquals("sales_revenue", result.get("standardName"));
    }

    @Test
    void getMetricTermMappings_returnsNonEmptyList() {
        Mockito.when(metricDefinitionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of());

        List<Map<String, Object>> mappings = schemaMapperService.getMetricTermMappings();

        Assertions.assertFalse(mappings.isEmpty());
    }

    @Test
    void rewriteQuery_withMetricFromDb_rewritesCorrectly() {
        MetricDefinition metric = new MetricDefinition();
        metric.setMetricCode("prod_output");
        metric.setMetricName("产量");
        metric.setDeleted(0);

        Mockito.when(metricDefinitionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(metric));

        String result = schemaMapperService.rewriteQuery("产量的趋势");

        Assertions.assertTrue(result.contains("产量"));
    }
}
