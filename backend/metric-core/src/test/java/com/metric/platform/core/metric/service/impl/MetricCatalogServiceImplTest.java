package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.MybatisConfiguration;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.TableInfoHelper;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.metric.dto.MetricCatalogDTO;
import com.metric.platform.core.metric.dto.MetricCatalogStatisticsDTO;
import com.metric.platform.core.metric.dto.MetricDTO;
import com.metric.platform.core.metric.service.MetricService;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import com.metric.platform.infra.persistence.mapper.MetricTagRelationMapper;
import com.metric.platform.infra.persistence.mapper.MetricVersionMapper;
import com.metric.platform.infra.persistence.mapper.MetricReportMapper;
import com.metric.platform.infra.persistence.mapper.MetricDerivedRelationMapper;
import org.apache.ibatis.builder.MapperBuilderAssistant;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;

@ExtendWith(MockitoExtension.class)
class MetricCatalogServiceImplTest {

    @Mock
    private MetricDefinitionMapper metricMapper;

    @Mock
    private MetricService metricService;

    @Mock
    private MetricTagRelationMapper tagRelationMapper;

    @Mock
    private MetricDerivedRelationMapper derivedRelationMapper;

    @Mock
    private MetricVersionMapper metricVersionMapper;

    @Mock
    private MetricReportMapper metricReportMapper;

    private MetricCatalogServiceImpl metricCatalogService;

    @BeforeAll
    static void initMybatisPlusCache() {
        if (TableInfoHelper.getTableInfo(MetricDefinition.class) == null) {
            MybatisConfiguration configuration = new MybatisConfiguration();
            MapperBuilderAssistant assistant = new MapperBuilderAssistant(configuration, "");
            TableInfoHelper.initTableInfo(assistant, MetricDefinition.class);
        }
    }

    @BeforeEach
    void setUp() {
        metricCatalogService = new MetricCatalogServiceImpl(metricMapper, metricService,
                tagRelationMapper, derivedRelationMapper, metricVersionMapper, metricReportMapper, null);
    }

    @Test
    void getStatistics_returnsCorrectCounts() {
        Mockito.when(metricMapper.selectCount(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(100L, 60L, 40L, 80L, 10L, 10L);
        Mockito.when(metricMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        MetricCatalogStatisticsDTO result = metricCatalogService.getStatistics();

        Assertions.assertEquals(100L, result.getTotalMetrics());
        Assertions.assertEquals(60L, result.getAtomicCount());
        Assertions.assertEquals(40L, result.getDerivedCount());
    }

    @Test
    void listBusinessDomains_returnsDistinctDomains() {
        MetricDefinition m1 = new MetricDefinition();
        m1.setBusinessDomain("finance");
        MetricDefinition m2 = new MetricDefinition();
        m2.setBusinessDomain("sales");
        MetricDefinition m3 = new MetricDefinition();
        m3.setBusinessDomain("finance");

        Mockito.when(metricMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(m1, m2, m3));

        List<String> domains = metricCatalogService.listBusinessDomains();

        Assertions.assertEquals(2, domains.size());
        Assertions.assertTrue(domains.contains("finance"));
        Assertions.assertTrue(domains.contains("sales"));
    }

    @Test
    void listCategories_returnsDistinctCategories() {
        MetricDefinition m1 = new MetricDefinition();
        m1.setCategory("core");
        MetricDefinition m2 = new MetricDefinition();
        m2.setCategory("secondary");

        Mockito.when(metricMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(m1, m2));

        List<String> categories = metricCatalogService.listCategories();

        Assertions.assertEquals(2, categories.size());
        Assertions.assertTrue(categories.contains("core"));
        Assertions.assertTrue(categories.contains("secondary"));
    }

    @Test
    void search_delegatesToMetricService() {
        MetricCatalogDTO.SearchRequest request = new MetricCatalogDTO.SearchRequest();
        request.setPage(1);
        request.setSize(10);
        request.setKeyword("revenue");

        PageResult<MetricDTO> pageResult =
                new PageResult<>(Collections.emptyList(), 0L, 1, 10);
        Mockito.when(metricService.listMetrics(Mockito.any(MetricDTO.QueryRequest.class))).thenReturn(pageResult);

        PageResult<MetricDTO> result = metricCatalogService.search(request);

        Assertions.assertEquals(0L, result.getTotal());
        Mockito.verify(metricService).listMetrics(Mockito.any(MetricDTO.QueryRequest.class));
    }
}
