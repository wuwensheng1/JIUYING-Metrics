package com.metric.platform.core.metric.service.impl;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.service.RedisService;
import com.metric.platform.core.metric.dto.MetricDTO;
import com.metric.platform.core.metric.service.MetricService;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import com.metric.platform.infra.persistence.entity.MetricTag;
import com.metric.platform.infra.persistence.entity.MetricTagRelation;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import com.metric.platform.infra.persistence.mapper.MetricTagMapper;
import com.metric.platform.infra.persistence.mapper.MetricTagRelationMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.jdbc.Sql;

import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(classes = com.metric.platform.TestApplication.class)
@ActiveProfiles("test")
@Sql(scripts = "/schema-integration-test.sql")
class MetricServiceIntegrationTest {

    @Autowired
    private MetricService metricService;

    @Autowired
    private MetricDefinitionMapper metricMapper;

    @Autowired
    private MetricTagMapper tagMapper;

    @Autowired
    private MetricTagRelationMapper tagRelationMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockBean
    private RedisService redisService;

    @MockBean
    private RedisTemplate<String, Object> redisTemplate;

    @BeforeEach
    void cleanUp() {
        jdbcTemplate.execute("DELETE FROM metric_tag_relation");
        jdbcTemplate.execute("DELETE FROM metric_dimension_relation");
        jdbcTemplate.execute("DELETE FROM metric_derived_relation");
        jdbcTemplate.execute("DELETE FROM metric_rating");
        jdbcTemplate.execute("DELETE FROM metric_apply");
        jdbcTemplate.execute("DELETE FROM metric_definition");
        jdbcTemplate.execute("DELETE FROM metric_tag");
        jdbcTemplate.execute("DELETE FROM metric_dimension");
    }

    @Test
    void createMetric_shouldPersistToDatabase() {
        MetricDTO.CreateRequest request = new MetricDTO.CreateRequest();
        request.setMetricCode("TEST_001");
        request.setMetricName("测试指标");
        request.setMetricType("atomic");
        request.setBusinessDomain("production");
        request.setTimePeriod("day");
        request.setSqlQuery("SELECT 1");

        metricService.createMetric(request);

        MetricDTO.QueryRequest query = new MetricDTO.QueryRequest();
        query.setPage(1);
        query.setSize(10);
        PageResult<MetricDTO> result = metricService.listMetrics(query);

        assertEquals(1, result.getTotal());
        assertEquals("TEST_001", result.getRecords().get(0).getMetricCode());
        assertEquals("测试指标", result.getRecords().get(0).getMetricName());
        assertEquals("atomic", result.getRecords().get(0).getMetricType());
        assertEquals("production", result.getRecords().get(0).getBusinessDomain());
    }

    @Test
    void createMetric_withDefaultValues_shouldSetDefaults() {
        MetricDTO.CreateRequest request = new MetricDTO.CreateRequest();
        request.setMetricCode("DEFAULT_001");
        request.setMetricName("默认值测试");

        metricService.createMetric(request);

        MetricDTO.QueryRequest query = new MetricDTO.QueryRequest();
        query.setPage(1);
        query.setSize(10);
        PageResult<MetricDTO> result = metricService.listMetrics(query);

        MetricDTO dto = result.getRecords().get(0);
        assertEquals("atomic", dto.getMetricType());
        assertEquals("planning", dto.getLifecycle());
        assertEquals("medium", dto.getDataReliability());
        assertEquals(0, dto.getViewCount());
        assertEquals(0, dto.getSubscribeCount());
        assertEquals(1, dto.getStatus());
    }

    @Test
    void createMetric_duplicateCode_shouldThrow() {
        MetricDTO.CreateRequest request = new MetricDTO.CreateRequest();
        request.setMetricCode("DUP_001");
        request.setMetricName("第一个");
        request.setMetricType("atomic");
        metricService.createMetric(request);

        MetricDTO.CreateRequest request2 = new MetricDTO.CreateRequest();
        request2.setMetricCode("DUP_001");
        request2.setMetricName("第二个");
        request2.setMetricType("atomic");

        assertThrows(Exception.class, () -> metricService.createMetric(request2));
    }

    @Test
    void getMetricById_shouldReturnCorrectMetric() {
        MetricDTO.CreateRequest request = new MetricDTO.CreateRequest();
        request.setMetricCode("GET_001");
        request.setMetricName("查询测试");
        request.setMetricType("derived");
        request.setDescription("这是一个派生指标");
        metricService.createMetric(request);

        MetricDTO.QueryRequest query = new MetricDTO.QueryRequest();
        query.setPage(1);
        query.setSize(10);
        PageResult<MetricDTO> list = metricService.listMetrics(query);
        Long id = list.getRecords().get(0).getId();

        MetricDTO result = metricService.getMetricById(id);

        assertEquals("GET_001", result.getMetricCode());
        assertEquals("查询测试", result.getMetricName());
        assertEquals("derived", result.getMetricType());
        assertEquals("这是一个派生指标", result.getDescription());
    }

    @Test
    void getMetricById_notFound_shouldThrow404() {
        Exception ex = assertThrows(Exception.class, () -> metricService.getMetricById(99999L));
        assertTrue(ex.getMessage().contains("指标不存在") || ex.getMessage().contains("404"));
    }

    @Test
    void updateMetric_shouldPersistChanges() {
        MetricDefinition metric = new MetricDefinition();
        metric.setMetricCode("UPD_001");
        metric.setMetricName("原始名称");
        metric.setMetricType("atomic");
        metric.setLifecycle("planning");
        metric.setDataReliability("medium");
        metric.setStatus(1);
        metricMapper.insert(metric);

        MetricDTO.UpdateRequest update = new MetricDTO.UpdateRequest();
        update.setMetricName("更新名称");
        update.setDescription("新描述");
        update.setBusinessDomain("finance");
        update.setLifecycle("active");

        metricService.updateMetric(metric.getId(), update);

        MetricDefinition updated = metricMapper.selectById(metric.getId());
        assertEquals("更新名称", updated.getMetricName());
        assertEquals("新描述", updated.getDescription());
        assertEquals("finance", updated.getBusinessDomain());
        assertEquals("active", updated.getLifecycle());
    }

    @Test
    void deleteMetric_shouldLogicallyDelete() {
        MetricDefinition metric = new MetricDefinition();
        metric.setMetricCode("DEL_001");
        metric.setMetricName("待删除");
        metric.setMetricType("atomic");
        metric.setLifecycle("planning");
        metric.setDataReliability("medium");
        metric.setStatus(1);
        metricMapper.insert(metric);

        metricService.deleteMetric(metric.getId());

        MetricDefinition deleted = metricMapper.selectById(metric.getId());
        assertNull(deleted);
    }

    @Test
    void deleteMetric_notFound_shouldThrow404() {
        Exception ex = assertThrows(Exception.class, () -> metricService.deleteMetric(99999L));
        assertTrue(ex.getMessage().contains("指标不存在") || ex.getMessage().contains("404"));
    }

    @Test
    void listMetrics_withKeyword_shouldFilter() {
        MetricDTO.CreateRequest r1 = new MetricDTO.CreateRequest();
        r1.setMetricCode("KW_REVENUE");
        r1.setMetricName("营收指标");
        r1.setMetricType("atomic");
        metricService.createMetric(r1);

        MetricDTO.CreateRequest r2 = new MetricDTO.CreateRequest();
        r2.setMetricCode("KW_COST");
        r2.setMetricName("成本指标");
        r2.setMetricType("atomic");
        metricService.createMetric(r2);

        MetricDTO.QueryRequest query = new MetricDTO.QueryRequest();
        query.setKeyword("营收");
        query.setPage(1);
        query.setSize(10);
        PageResult<MetricDTO> result = metricService.listMetrics(query);

        assertEquals(1, result.getTotal());
        assertEquals("KW_REVENUE", result.getRecords().get(0).getMetricCode());
    }

    @Test
    void listMetrics_withMetricType_shouldFilter() {
        MetricDTO.CreateRequest r1 = new MetricDTO.CreateRequest();
        r1.setMetricCode("TYPE_ATOMIC");
        r1.setMetricName("原子指标");
        r1.setMetricType("atomic");
        metricService.createMetric(r1);

        MetricDTO.CreateRequest r2 = new MetricDTO.CreateRequest();
        r2.setMetricCode("TYPE_DERIVED");
        r2.setMetricName("派生指标");
        r2.setMetricType("derived");
        metricService.createMetric(r2);

        MetricDTO.QueryRequest query = new MetricDTO.QueryRequest();
        query.setMetricType("derived");
        query.setPage(1);
        query.setSize(10);
        PageResult<MetricDTO> result = metricService.listMetrics(query);

        assertEquals(1, result.getTotal());
        assertEquals("TYPE_DERIVED", result.getRecords().get(0).getMetricCode());
    }

    @Test
    void listMetrics_withBusinessDomain_shouldFilter() {
        MetricDTO.CreateRequest r1 = new MetricDTO.CreateRequest();
        r1.setMetricCode("DOM_FIN");
        r1.setMetricName("金融指标");
        r1.setMetricType("atomic");
        r1.setBusinessDomain("finance");
        metricService.createMetric(r1);

        MetricDTO.CreateRequest r2 = new MetricDTO.CreateRequest();
        r2.setMetricCode("DOM_PROD");
        r2.setMetricName("生产指标");
        r2.setMetricType("atomic");
        r2.setBusinessDomain("production");
        metricService.createMetric(r2);

        MetricDTO.QueryRequest query = new MetricDTO.QueryRequest();
        query.setBusinessDomain("finance");
        query.setPage(1);
        query.setSize(10);
        PageResult<MetricDTO> result = metricService.listMetrics(query);

        assertEquals(1, result.getTotal());
        assertEquals("DOM_FIN", result.getRecords().get(0).getMetricCode());
    }

    @Test
    void updateLifecycle_shouldChangeLifecycleState() {
        MetricDefinition metric = new MetricDefinition();
        metric.setMetricCode("LC_001");
        metric.setMetricName("生命周期测试");
        metric.setMetricType("atomic");
        metric.setLifecycle("planning");
        metric.setDataReliability("medium");
        metric.setStatus(1);
        metricMapper.insert(metric);

        MetricDTO.LifecycleRequest request = new MetricDTO.LifecycleRequest();
        request.setLifecycle("active");

        metricService.updateLifecycle(metric.getId(), request);

        MetricDefinition updated = metricMapper.selectById(metric.getId());
        assertEquals("active", updated.getLifecycle());
    }

    @Test
    void incrementViewCount_shouldIncrementByOne() {
        MetricDefinition metric = new MetricDefinition();
        metric.setMetricCode("VIEW_001");
        metric.setMetricName("浏览测试");
        metric.setMetricType("atomic");
        metric.setLifecycle("planning");
        metric.setDataReliability("medium");
        metric.setStatus(1);
        metric.setViewCount(5);
        metricMapper.insert(metric);

        metricService.incrementViewCount(metric.getId());

        MetricDefinition updated = metricMapper.selectById(metric.getId());
        assertEquals(6, updated.getViewCount());
    }

    @Test
    void incrementSubscribeCount_shouldIncrementByOne() {
        MetricDefinition metric = new MetricDefinition();
        metric.setMetricCode("SUB_001");
        metric.setMetricName("订阅测试");
        metric.setMetricType("atomic");
        metric.setLifecycle("planning");
        metric.setDataReliability("medium");
        metric.setStatus(1);
        metric.setSubscribeCount(3);
        metricMapper.insert(metric);

        metricService.incrementSubscribeCount(metric.getId());

        MetricDefinition updated = metricMapper.selectById(metric.getId());
        assertEquals(4, updated.getSubscribeCount());
    }

    @Test
    void batchClassify_shouldUpdateDomainAndCategory() {
        MetricDefinition m1 = new MetricDefinition();
        m1.setMetricCode("BC_001");
        m1.setMetricName("批量分类1");
        m1.setMetricType("atomic");
        m1.setLifecycle("planning");
        m1.setDataReliability("medium");
        m1.setStatus(1);
        metricMapper.insert(m1);

        MetricDefinition m2 = new MetricDefinition();
        m2.setMetricCode("BC_002");
        m2.setMetricName("批量分类2");
        m2.setMetricType("atomic");
        m2.setLifecycle("planning");
        m2.setDataReliability("medium");
        m2.setStatus(1);
        metricMapper.insert(m2);

        MetricDTO.BatchClassifyRequest request = new MetricDTO.BatchClassifyRequest();
        request.setMetricIds(java.util.List.of(m1.getId(), m2.getId()));
        request.setBusinessDomain("sales");
        request.setCategory("revenue");

        metricService.batchClassify(request);

        MetricDefinition updated1 = metricMapper.selectById(m1.getId());
        MetricDefinition updated2 = metricMapper.selectById(m2.getId());
        assertEquals("sales", updated1.getBusinessDomain());
        assertEquals("revenue", updated1.getCategory());
        assertEquals("sales", updated2.getBusinessDomain());
        assertEquals("revenue", updated2.getCategory());
    }

    @Test
    void createMetric_withTagRelations_shouldPersistRelations() {
        MetricTag tag = new MetricTag();
        tag.setTagCode("TAG_001");
        tag.setTagName("重要指标");
        tagMapper.insert(tag);

        MetricDTO.CreateRequest request = new MetricDTO.CreateRequest();
        request.setMetricCode("TAG_REL_001");
        request.setMetricName("标签关联测试");
        request.setMetricType("atomic");
        request.setTagIds(java.util.List.of(tag.getId()));

        metricService.createMetric(request);

        MetricDTO.QueryRequest query = new MetricDTO.QueryRequest();
        query.setPage(1);
        query.setSize(10);
        PageResult<MetricDTO> result = metricService.listMetrics(query);

        assertEquals(1, result.getTotal());
        MetricDTO dto = result.getRecords().get(0);
        assertEquals(1, dto.getTagIds().size());
        assertEquals(tag.getId(), dto.getTagIds().get(0));
        assertTrue(dto.getTagNames().contains("重要指标"));
    }
}
