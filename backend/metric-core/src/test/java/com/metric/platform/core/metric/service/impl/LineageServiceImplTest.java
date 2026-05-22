package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.metric.dto.LineageDTO;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import com.metric.platform.infra.persistence.entity.MetricDerivedRelation;
import com.metric.platform.infra.persistence.entity.MetricDimensionRelation;
import com.metric.platform.infra.persistence.entity.MetricDimension;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import com.metric.platform.infra.persistence.mapper.MetricDimensionRelationMapper;
import com.metric.platform.infra.persistence.mapper.MetricDerivedRelationMapper;
import com.metric.platform.infra.persistence.mapper.MetricDimensionMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;

@ExtendWith(MockitoExtension.class)
class LineageServiceImplTest {

    @Mock
    private MetricDefinitionMapper metricDefinitionMapper;

    @Mock
    private MetricDimensionRelationMapper dimensionRelationMapper;

    @Mock
    private MetricDerivedRelationMapper derivedRelationMapper;

    @Mock
    private MetricDimensionMapper dimensionMapper;

    @InjectMocks
    private LineageServiceImpl lineageService;

    @Test
    void getLineage_success_returnsLineageDTO() {
        MetricDefinition metric = new MetricDefinition();
        metric.setId(1L);
        metric.setMetricCode("total_revenue");
        metric.setMetricName("总收入");

        Mockito.when(metricDefinitionMapper.selectOne(Mockito.any(LambdaQueryWrapper.class))).thenReturn(metric);
        Mockito.when(dimensionRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());
        Mockito.when(derivedRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        LineageDTO result = lineageService.getLineage("total_revenue");

        Assertions.assertEquals("total_revenue", result.getMetricCode());
        Assertions.assertEquals("总收入", result.getMetricName());
        Assertions.assertNotNull(result.getNodes());
        Assertions.assertNotNull(result.getEdges());
    }

    @Test
    void getLineage_notFound_throws404() {
        Mockito.when(metricDefinitionMapper.selectOne(Mockito.any(LambdaQueryWrapper.class))).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> lineageService.getLineage("nonexistent"));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void getUpstream_returnsDimensionAndDerivedNodes() {
        MetricDefinition metric = new MetricDefinition();
        metric.setId(1L);
        metric.setMetricCode("growth_rate");
        metric.setMetricName("增长率");

        MetricDimensionRelation dimRel = new MetricDimensionRelation();
        dimRel.setMetricId(1L);
        dimRel.setDimensionId(10L);

        MetricDimension dim = new MetricDimension();
        dim.setId(10L);
        dim.setDimensionCode("dim_region");
        dim.setDimensionName("区域维度");

        MetricDerivedRelation derivedRel = new MetricDerivedRelation();
        derivedRel.setDerivedMetricId(1L);
        derivedRel.setAtomicMetricId(2L);

        MetricDefinition atomic = new MetricDefinition();
        atomic.setId(2L);
        atomic.setMetricCode("revenue");
        atomic.setMetricName("收入");

        Mockito.when(metricDefinitionMapper.selectOne(Mockito.any(LambdaQueryWrapper.class))).thenReturn(metric);
        Mockito.when(dimensionRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(dimRel));
        Mockito.when(dimensionMapper.selectById(10L)).thenReturn(dim);
        Mockito.when(derivedRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(derivedRel));
        Mockito.when(metricDefinitionMapper.selectById(2L)).thenReturn(atomic);

        List<LineageDTO.LineageNode> result = lineageService.getUpstream("growth_rate");

        Assertions.assertEquals(2, result.size());
    }

    @Test
    void searchMetrics_returnsSearchResults() {
        MetricDefinition m1 = new MetricDefinition();
        m1.setId(1L);
        m1.setMetricCode("total_revenue");
        m1.setMetricName("总收入");

        MetricDefinition m2 = new MetricDefinition();
        m2.setId(2L);
        m2.setMetricCode("revenue_growth");
        m2.setMetricName("收入增长");

        Mockito.when(metricDefinitionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(m1, m2));

        List<LineageDTO.MetricSearchResult> result = lineageService.searchMetrics("revenue");

        Assertions.assertEquals(2, result.size());
        Assertions.assertEquals("total_revenue", result.get(0).getCode());
        Assertions.assertEquals("revenue_growth", result.get(1).getCode());
    }

    @Test
    void analyzeImpact_returnsImpactResult() {
        MetricDefinition metric = new MetricDefinition();
        metric.setId(1L);
        metric.setMetricCode("total_revenue");
        metric.setMetricName("总收入");

        Mockito.when(metricDefinitionMapper.selectOne(Mockito.any(LambdaQueryWrapper.class))).thenReturn(metric);
        Mockito.when(dimensionRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());
        Mockito.when(derivedRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        LineageDTO.ImpactAnalysisResult result = lineageService.analyzeImpact("total_revenue");

        Assertions.assertEquals("total_revenue", result.getMetricCode());
        Assertions.assertEquals(0, result.getImpactMetrics());
        Assertions.assertEquals(0, result.getImpactScore());
    }
}
