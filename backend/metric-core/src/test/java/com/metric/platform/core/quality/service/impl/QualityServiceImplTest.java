package com.metric.platform.core.quality.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.quality.dto.QualityDTO;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import com.metric.platform.infra.persistence.entity.QualityDetection;
import com.metric.platform.infra.persistence.entity.QualityRule;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import com.metric.platform.infra.persistence.mapper.QualityDetectionMapper;
import com.metric.platform.infra.persistence.mapper.QualityRuleMapper;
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
class QualityServiceImplTest {

    @Mock
    private QualityRuleMapper qualityRuleMapper;

    @Mock
    private QualityDetectionMapper qualityDetectionMapper;

    @Mock
    private MetricDefinitionMapper metricDefinitionMapper;

    @InjectMocks
    private QualityServiceImpl qualityService;

    @Test
    void listRules_withFilters_returnsFilteredRules() {
        QualityDTO.QueryRequest request = new QualityDTO.QueryRequest();
        request.setKeyword("naming");
        request.setRuleType("naming");
        request.setStatus("enabled");

        QualityRule rule = new QualityRule();
        rule.setId(1L);
        rule.setRuleName("Naming Convention Check");
        rule.setRuleType("naming");
        rule.setStatus("enabled");

        Page<QualityRule> page = new Page<>(1, 20);
        page.setRecords(List.of(rule));
        page.setTotal(1);

        Mockito.when(qualityRuleMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);

        PageResult<QualityDTO.QualityRuleDTO> result = qualityService.listRules(request);

        Assertions.assertEquals(1, result.getTotal());
        Assertions.assertEquals("Naming Convention Check", result.getRecords().get(0).getRuleName());
    }

    @Test
    void createRule_success_insertsRule() {
        QualityDTO.CreateRequest request = new QualityDTO.CreateRequest();
        request.setRuleName("New Rule");
        request.setMetricId(1L);
        request.setMetricName("Test Metric");
        request.setRuleType("naming");
        request.setFrequency("daily");
        request.setStatus("enabled");

        Mockito.when(qualityRuleMapper.insert(Mockito.any(QualityRule.class))).thenReturn(1);

        qualityService.createRule(request);

        Mockito.verify(qualityRuleMapper).insert(Mockito.any(QualityRule.class));
    }

    @Test
    void deleteRule_success_deletesRule() {
        QualityRule rule = new QualityRule();
        rule.setId(1L);
        rule.setRuleName("Rule to Delete");

        Mockito.when(qualityRuleMapper.selectById(1L)).thenReturn(rule);
        Mockito.when(qualityRuleMapper.updateById(rule)).thenReturn(1);

        qualityService.deleteRule(1L);

        Assertions.assertEquals(1, rule.getDeleted());
        Mockito.verify(qualityRuleMapper).updateById(rule);
    }

    @Test
    void deleteRule_notFound_throws404() {
        Mockito.when(qualityRuleMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> qualityService.deleteRule(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void checkCompliance_fullyCompliant_returnsScore100() {
        MetricDefinition metric = new MetricDefinition();
        metric.setId(1L);
        metric.setMetricCode("total_revenue");
        metric.setMetricName("Total Revenue");
        metric.setDescription("Total revenue description");
        metric.setSqlCalculate("SELECT SUM(amount) FROM sales GROUP BY region");
        metric.setSqlQuery("SELECT * FROM sales WHERE year = 2024");
        metric.setBusinessDomain("finance");
        metric.setCategory("revenue");

        Mockito.when(metricDefinitionMapper.selectById(1L)).thenReturn(metric);

        Map<String, Object> result = qualityService.checkCompliance(1L);

        Assertions.assertEquals(100, result.get("score"));
        Assertions.assertEquals(5, result.get("passedChecks"));
        Assertions.assertEquals(5, result.get("totalChecks"));
        List<?> issues = (List<?>) result.get("issues");
        Assertions.assertTrue(issues.isEmpty());
    }

    @Test
    void checkCompliance_missingDescription_returnsScore80() {
        MetricDefinition metric = new MetricDefinition();
        metric.setId(2L);
        metric.setMetricCode("total_revenue");
        metric.setMetricName("Revenue");
        metric.setDescription(null);
        metric.setSqlCalculate("SELECT SUM(amount) FROM sales GROUP BY region");
        metric.setSqlQuery("SELECT * FROM sales WHERE year = 2024");
        metric.setBusinessDomain("finance");
        metric.setCategory("revenue");

        Mockito.when(metricDefinitionMapper.selectById(2L)).thenReturn(metric);

        Map<String, Object> result = qualityService.checkCompliance(2L);

        Assertions.assertEquals(80, result.get("score"));
        Assertions.assertEquals(4, result.get("passedChecks"));
        List<?> issues = (List<?>) result.get("issues");
        Assertions.assertEquals(1, issues.size());
    }

    @Test
    void checkCompliance_badNaming_returnsScore80() {
        MetricDefinition metric = new MetricDefinition();
        metric.setId(3L);
        metric.setMetricCode("TotalRevenue");
        metric.setMetricName("Total Revenue");
        metric.setDescription("Revenue description");
        metric.setSqlCalculate("SELECT SUM(amount) FROM sales GROUP BY region");
        metric.setSqlQuery("SELECT * FROM sales WHERE year = 2024");
        metric.setBusinessDomain("finance");
        metric.setCategory("revenue");

        Mockito.when(metricDefinitionMapper.selectById(3L)).thenReturn(metric);

        Map<String, Object> result = qualityService.checkCompliance(3L);

        Assertions.assertEquals(80, result.get("score"));
        Assertions.assertEquals(4, result.get("passedChecks"));
        List<?> issues = (List<?>) result.get("issues");
        Assertions.assertEquals(1, issues.size());
    }

    @Test
    void runDetection_success_insertsDetection() {
        QualityRule rule = new QualityRule();
        rule.setId(1L);
        rule.setRuleName("Naming Check");
        rule.setMetricName("Test Metric");

        Mockito.when(qualityRuleMapper.selectById(1L)).thenReturn(rule);
        Mockito.when(qualityDetectionMapper.insert(Mockito.any(QualityDetection.class))).thenReturn(1);

        qualityService.runDetection(1L);

        Mockito.verify(qualityDetectionMapper).insert(Mockito.any(QualityDetection.class));
    }

    @Test
    void runDetection_notFound_throws404() {
        Mockito.when(qualityRuleMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> qualityService.runDetection(999L));
        Assertions.assertEquals(404, exception.getCode());
    }
}
