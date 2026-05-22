package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.event.EventPublisher;
import com.metric.platform.core.metric.dto.MetricDTO;
import com.metric.platform.core.metric.mapper.MetricMapper;
import com.metric.platform.infra.persistence.entity.*;
import com.metric.platform.infra.persistence.mapper.*;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@ExtendWith(MockitoExtension.class)
class MetricServiceImplTest {

    @Mock
    private MetricDefinitionMapper metricMapper;

    @Mock
    private MetricTagRelationMapper tagRelationMapper;

    @Mock
    private MetricDimensionRelationMapper dimensionRelationMapper;

    @Mock
    private MetricDerivedRelationMapper derivedRelationMapper;

    @Mock
    private MetricTagMapper tagMapper;

    @Mock
    private MetricDimensionMapper dimensionMapper;

    @Mock
    private MetricApplyMapper metricApplyMapper;

    @Mock
    private MetricRatingMapper ratingMapper;

    @Mock
    private MetricMapper metricStructMapper;

    @Mock
    private EventPublisher eventPublisher;

    @InjectMocks
    private MetricServiceImpl metricService;

    @BeforeEach
    void setUp() {
        Mockito.lenient().when(metricStructMapper.toDTO(Mockito.any(MetricDefinition.class))).thenAnswer(invocation -> {
            MetricDefinition entity = invocation.getArgument(0);
            MetricDTO dto = new MetricDTO();
            dto.setId(entity.getId());
            dto.setMetricCode(entity.getMetricCode());
            dto.setMetricName(entity.getMetricName());
            dto.setAliasName(entity.getAliasName());
            dto.setMetricType(entity.getMetricType());
            dto.setBusinessDomain(entity.getBusinessDomain());
            dto.setTimePeriod(entity.getTimePeriod());
            dto.setOrganization(entity.getOrganization());
            dto.setDevice(entity.getDevice());
            dto.setEquipment(entity.getEquipment());
            dto.setSqlQuery(entity.getSqlQuery());
            dto.setSqlCalculate(entity.getSqlCalculate());
            dto.setCategory(entity.getCategory());
            dto.setDescription(entity.getDescription());
            dto.setUnit(entity.getUnit());
            dto.setLifecycle(entity.getLifecycle());
            dto.setDataReliability(entity.getDataReliability());
            dto.setBusinessOwner(entity.getBusinessOwner());
            dto.setTechnicalOwner(entity.getTechnicalOwner());
            dto.setDataSteward(entity.getDataSteward());
            dto.setCurrentVersion(entity.getCurrentVersion());
            dto.setViewCount(entity.getViewCount());
            dto.setSubscribeCount(entity.getSubscribeCount());
            dto.setStatus(entity.getStatus());
            dto.setCreatedAt(entity.getCreatedAt());
            dto.setUpdatedAt(entity.getUpdatedAt());
            return dto;
        });

        Mockito.lenient().when(metricStructMapper.toEntity(Mockito.any(MetricDTO.CreateRequest.class))).thenAnswer(invocation -> {
            MetricDTO.CreateRequest request = invocation.getArgument(0);
            MetricDefinition entity = new MetricDefinition();
            entity.setMetricCode(request.getMetricCode());
            entity.setMetricName(request.getMetricName());
            entity.setAliasName(request.getAliasName());
            entity.setMetricType(request.getMetricType());
            entity.setBusinessDomain(request.getBusinessDomain());
            entity.setTimePeriod(request.getTimePeriod());
            entity.setOrganization(request.getOrganization());
            entity.setDevice(request.getDevice());
            entity.setEquipment(request.getEquipment());
            entity.setSqlQuery(request.getSqlQuery());
            entity.setSqlCalculate(request.getSqlCalculate());
            entity.setCategory(request.getCategory());
            entity.setDescription(request.getDescription());
            entity.setUnit(request.getUnit());
            entity.setLifecycle(request.getLifecycle());
            entity.setDataReliability(request.getDataReliability());
            entity.setBusinessOwner(request.getBusinessOwner());
            entity.setTechnicalOwner(request.getTechnicalOwner());
            entity.setDataSteward(request.getDataSteward());
            return entity;
        });
    }

    @Test
    void listMetrics_withKeyword_returnsFilteredResults() {
        MetricDTO.QueryRequest request = new MetricDTO.QueryRequest();
        request.setKeyword("revenue");

        MetricDefinition metric = new MetricDefinition();
        metric.setId(1L);
        metric.setMetricCode("total_revenue");
        metric.setMetricName("Total Revenue");
        metric.setMetricType("atomic");

        Page<MetricDefinition> page = new Page<>(1, 20);
        page.setRecords(List.of(metric));
        page.setTotal(1);

        Mockito.when(metricMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);
        Mockito.when(tagRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());
        Mockito.when(dimensionRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());
        Mockito.when(ratingMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        PageResult<MetricDTO> result = metricService.listMetrics(request);

        Assertions.assertEquals(1, result.getTotal());
        Assertions.assertEquals(1, result.getRecords().size());
        Assertions.assertEquals("total_revenue", result.getRecords().get(0).getMetricCode());
    }

    @Test
    void listMetrics_withMetricType_returnsFilteredResults() {
        MetricDTO.QueryRequest request = new MetricDTO.QueryRequest();
        request.setMetricType("derived");

        MetricDefinition metric = new MetricDefinition();
        metric.setId(2L);
        metric.setMetricCode("growth_rate");
        metric.setMetricName("Growth Rate");
        metric.setMetricType("derived");

        Page<MetricDefinition> page = new Page<>(1, 20);
        page.setRecords(List.of(metric));
        page.setTotal(1);

        Mockito.when(metricMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);
        Mockito.when(tagRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());
        Mockito.when(dimensionRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());
        Mockito.when(derivedRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());
        Mockito.when(ratingMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        PageResult<MetricDTO> result = metricService.listMetrics(request);

        Assertions.assertEquals(1, result.getTotal());
    }

    @Test
    void listMetrics_withBusinessDomain_returnsFilteredResults() {
        MetricDTO.QueryRequest request = new MetricDTO.QueryRequest();
        request.setBusinessDomain("finance");

        MetricDefinition metric = new MetricDefinition();
        metric.setId(3L);
        metric.setMetricCode("profit_margin");
        metric.setMetricName("Profit Margin");
        metric.setMetricType("atomic");
        metric.setBusinessDomain("finance");

        Page<MetricDefinition> page = new Page<>(1, 20);
        page.setRecords(List.of(metric));
        page.setTotal(1);

        Mockito.when(metricMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);
        Mockito.when(tagRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());
        Mockito.when(dimensionRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());
        Mockito.when(ratingMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        PageResult<MetricDTO> result = metricService.listMetrics(request);

        Assertions.assertEquals(1, result.getTotal());
    }

    @Test
    void listMetrics_withTagIdNoMatches_returnsEmptyResult() {
        MetricDTO.QueryRequest request = new MetricDTO.QueryRequest();
        request.setTagId(999L);

        Mockito.when(tagRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        PageResult<MetricDTO> result = metricService.listMetrics(request);

        Assertions.assertEquals(0, result.getTotal());
        Assertions.assertTrue(result.getRecords().isEmpty());
    }

    @Test
    void getMetricById_success_returnsMetricDTO() {
        MetricDefinition metric = new MetricDefinition();
        metric.setId(1L);
        metric.setMetricCode("total_revenue");
        metric.setMetricName("Total Revenue");
        metric.setMetricType("atomic");

        Mockito.when(metricMapper.selectById(1L)).thenReturn(metric);
        Mockito.when(tagRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());
        Mockito.when(dimensionRelationMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());
        Mockito.when(ratingMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        MetricDTO result = metricService.getMetricById(1L);

        Assertions.assertEquals(1L, result.getId());
        Assertions.assertEquals("total_revenue", result.getMetricCode());
        Assertions.assertEquals("Total Revenue", result.getMetricName());
    }

    @Test
    void getMetricById_notFound_throws404() {
        Mockito.when(metricMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> metricService.getMetricById(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void createMetric_success_insertsMetric() {
        MetricDTO.CreateRequest request = new MetricDTO.CreateRequest();
        request.setMetricCode("new_metric");
        request.setMetricName("New Metric");

        Mockito.when(metricMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(0L);
        Mockito.when(metricMapper.insert(Mockito.any(MetricDefinition.class))).thenReturn(1);

        metricService.createMetric(request);

        Mockito.verify(metricMapper).insert(Mockito.any(MetricDefinition.class));
    }

    @Test
    void createMetric_duplicateCode_throwsBusinessException() {
        MetricDTO.CreateRequest request = new MetricDTO.CreateRequest();
        request.setMetricCode("existing_code");
        request.setMetricName("Existing Metric");

        Mockito.when(metricMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(1L);

        Assertions.assertThrows(BusinessException.class, () -> metricService.createMetric(request));
    }

    @Test
    void deleteMetric_success_deletesMetricAndRelations() {
        MetricDefinition metric = new MetricDefinition();
        metric.setId(1L);
        metric.setMetricCode("to_delete");

        Mockito.when(metricMapper.selectById(1L)).thenReturn(metric);
        Mockito.when(metricMapper.deleteById(1L)).thenReturn(1);
        Mockito.when(tagRelationMapper.delete(Mockito.any(LambdaQueryWrapper.class))).thenReturn(0);
        Mockito.when(dimensionRelationMapper.delete(Mockito.any(LambdaQueryWrapper.class))).thenReturn(0);
        Mockito.when(derivedRelationMapper.delete(Mockito.any(LambdaQueryWrapper.class))).thenReturn(0);

        metricService.deleteMetric(1L);

        Mockito.verify(metricMapper).deleteById(1L);
        Mockito.verify(tagRelationMapper).delete(Mockito.any(LambdaQueryWrapper.class));
        Mockito.verify(dimensionRelationMapper).delete(Mockito.any(LambdaQueryWrapper.class));
        Mockito.verify(derivedRelationMapper).delete(Mockito.any(LambdaQueryWrapper.class));
    }

    @Test
    void deleteMetric_notFound_throws404() {
        Mockito.when(metricMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> metricService.deleteMetric(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void updateLifecycle_success_updatesLifecycle() {
        MetricDefinition metric = new MetricDefinition();
        metric.setId(1L);
        metric.setMetricCode("test_metric");
        metric.setLifecycle("planning");

        MetricDTO.LifecycleRequest request = new MetricDTO.LifecycleRequest();
        request.setLifecycle("active");

        Mockito.when(metricMapper.selectById(1L)).thenReturn(metric);
        Mockito.when(metricMapper.updateById(Mockito.any(MetricDefinition.class))).thenReturn(1);

        metricService.updateLifecycle(1L, request);

        Mockito.verify(metricMapper).updateById(Mockito.any(MetricDefinition.class));
    }

    @Test
    void updateLifecycle_notFound_throws404() {
        MetricDTO.LifecycleRequest request = new MetricDTO.LifecycleRequest();
        request.setLifecycle("active");

        Mockito.when(metricMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> metricService.updateLifecycle(999L, request));
        Assertions.assertEquals(404, exception.getCode());
    }
}
