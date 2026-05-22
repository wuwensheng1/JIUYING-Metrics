package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.constants.BusinessConstants;
import com.metric.platform.core.metric.dto.MetricCatalogDTO;
import com.metric.platform.core.metric.dto.MetricCatalogStatisticsDTO;
import com.metric.platform.core.metric.dto.MetricDTO;
import com.metric.platform.core.metric.service.MetricCatalogService;
import com.metric.platform.core.metric.service.MetricService;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import com.metric.platform.infra.persistence.entity.MetricDerivedRelation;
import com.metric.platform.infra.persistence.entity.MetricReport;
import com.metric.platform.infra.persistence.entity.MetricTagRelation;
import com.metric.platform.infra.persistence.entity.MetricVersion;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import com.metric.platform.infra.persistence.mapper.MetricDerivedRelationMapper;
import com.metric.platform.infra.persistence.mapper.MetricReportMapper;
import com.metric.platform.infra.persistence.mapper.MetricTagRelationMapper;
import com.metric.platform.infra.persistence.mapper.MetricVersionMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class MetricCatalogServiceImpl implements MetricCatalogService {

    private final MetricDefinitionMapper metricMapper;
    private final MetricService metricService;
    private final MetricTagRelationMapper tagRelationMapper;
    private final MetricDerivedRelationMapper derivedRelationMapper;
    private final MetricVersionMapper metricVersionMapper;
    private final MetricReportMapper metricReportMapper;
    private final JdbcTemplate jdbcTemplate;

    @Override
    public MetricCatalogDTO getCatalog() {
        MetricCatalogDTO catalog = new MetricCatalogDTO();

        List<MetricDefinition> allMetrics = metricMapper.selectList(
                new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getStatus, BusinessConstants.MetricDefaults.STATUS_ACTIVE));

        List<MetricDefinition> hotMetrics = metricMapper.selectList(
                new LambdaQueryWrapper<MetricDefinition>()
                        .eq(MetricDefinition::getStatus, BusinessConstants.MetricDefaults.STATUS_ACTIVE)
                        .orderByDesc(MetricDefinition::getViewCount)
                        .last("LIMIT " + BusinessConstants.CatalogDefaults.HOT_METRIC_COUNT));

        List<MetricDefinition> recentMetrics = metricMapper.selectList(
                new LambdaQueryWrapper<MetricDefinition>()
                        .eq(MetricDefinition::getStatus, BusinessConstants.MetricDefaults.STATUS_ACTIVE)
                        .orderByDesc(MetricDefinition::getCreatedAt)
                        .last("LIMIT " + BusinessConstants.CatalogDefaults.RECENT_METRIC_COUNT));

        Set<Long> allMetricIds = new HashSet<>();
        allMetrics.forEach(m -> allMetricIds.add(m.getId()));
        hotMetrics.forEach(m -> allMetricIds.add(m.getId()));
        recentMetrics.forEach(m -> allMetricIds.add(m.getId()));
        Map<Long, List<MetricTagRelation>> tagRelMap = allMetricIds.isEmpty() ? Collections.emptyMap() :
                tagRelationMapper.selectList(
                        new LambdaQueryWrapper<MetricTagRelation>().in(MetricTagRelation::getMetricId, allMetricIds))
                        .stream().collect(Collectors.groupingBy(MetricTagRelation::getMetricId));

        Map<String, List<MetricDefinition>> grouped = allMetrics.stream()
                .collect(Collectors.groupingBy(m -> m.getBusinessDomain() != null ? m.getBusinessDomain() : "未分类"));

        List<MetricCatalogDTO.CategoryGroup> categories = new ArrayList<>();
        for (Map.Entry<String, List<MetricDefinition>> entry : grouped.entrySet()) {
            MetricCatalogDTO.CategoryGroup group = new MetricCatalogDTO.CategoryGroup();
            group.setName(entry.getKey());
            group.setCount(entry.getValue().size());
            group.setMetrics(entry.getValue().stream().limit(5).map(m -> convertToSimpleDTO(m, tagRelMap)).collect(Collectors.toList()));
            categories.add(group);
        }
        categories.sort((a, b) -> b.getCount() - a.getCount());
        catalog.setCategories(categories);

        catalog.setHotMetrics(hotMetrics.stream().map(m -> convertToSimpleDTO(m, tagRelMap)).collect(Collectors.toList()));
        catalog.setRecentMetrics(recentMetrics.stream().map(m -> convertToSimpleDTO(m, tagRelMap)).collect(Collectors.toList()));

        catalog.setStatistics(getStatistics());

        return catalog;
    }

    @Override
    public PageResult<MetricDTO> search(MetricCatalogDTO.SearchRequest request) {
        MetricDTO.QueryRequest query = new MetricDTO.QueryRequest();
        query.setPage(request.getPage());
        query.setSize(request.getSize());
        query.setKeyword(request.getKeyword());
        query.setMetricType(request.getMetricType());
        query.setBusinessDomain(request.getBusinessDomain());
        query.setLifecycle(request.getLifecycle());
        query.setCategory(request.getCategory());
        query.setTagId(request.getTagId());
        query.setDimensionId(request.getDimensionId());
        query.setSortBy(request.getSortBy());
        query.setSortOrder(request.getSortOrder());
        return metricService.listMetrics(query);
    }

    @Override
    public MetricCatalogDTO.MetricProfile getProfile(Long id) {
        MetricDTO dto = metricService.getMetricById(id);
        metricService.incrementViewCount(id);

        MetricCatalogDTO.MetricProfile profile = new MetricCatalogDTO.MetricProfile();
        profile.setId(dto.getId());
        profile.setMetricCode(dto.getMetricCode());
        profile.setMetricName(dto.getMetricName());
        profile.setAliasName(dto.getAliasName());
        profile.setMetricType(dto.getMetricType());
        profile.setBusinessDomain(dto.getBusinessDomain());
        profile.setTimePeriod(dto.getTimePeriod());
        profile.setOrganization(dto.getOrganization());
        profile.setDevice(dto.getDevice());
        profile.setEquipment(dto.getEquipment());
        profile.setSqlQuery(dto.getSqlQuery());
        profile.setSqlCalculate(dto.getSqlCalculate());
        profile.setCategory(dto.getCategory());
        profile.setDescription(dto.getDescription());
        profile.setUnit(dto.getUnit());
        profile.setLifecycle(dto.getLifecycle());
        profile.setDataReliability(dto.getDataReliability());
        profile.setBusinessOwner(dto.getBusinessOwner());
        profile.setTechnicalOwner(dto.getTechnicalOwner());
        profile.setDataSteward(dto.getDataSteward());
        profile.setCurrentVersion(dto.getCurrentVersion());
        profile.setViewCount(dto.getViewCount());
        profile.setSubscribeCount(dto.getSubscribeCount());
        profile.setStatus(dto.getStatus());
        profile.setCreatedAt(dto.getCreatedAt());
        profile.setUpdatedAt(dto.getUpdatedAt());
        profile.setTagIds(dto.getTagIds());
        profile.setTagNames(dto.getTagNames());
        profile.setDimensionIds(dto.getDimensionIds());
        profile.setDimensionNames(dto.getDimensionNames());
        profile.setRelatedAtomicMetricIds(dto.getRelatedAtomicMetricIds());

        if (dto.getRelatedAtomicMetricIds() != null && !dto.getRelatedAtomicMetricIds().isEmpty()) {
            List<String> names = metricMapper.selectBatchIds(dto.getRelatedAtomicMetricIds()).stream()
                    .map(MetricDefinition::getMetricName).collect(Collectors.toList());
            profile.setRelatedAtomicMetricNames(names);
        }

        List<MetricCatalogDTO.MetricLineage> lineages = new ArrayList<>();
        if (BusinessConstants.MetricDefaults.TYPE_DERIVED.equals(dto.getMetricType()) && dto.getRelatedAtomicMetricIds() != null && !dto.getRelatedAtomicMetricIds().isEmpty()) {
            Map<Long, MetricDefinition> atomicMap = metricMapper.selectBatchIds(dto.getRelatedAtomicMetricIds())
                    .stream().collect(Collectors.toMap(MetricDefinition::getId, m -> m));
            for (Long atomicId : dto.getRelatedAtomicMetricIds()) {
                MetricDefinition atomic = atomicMap.get(atomicId);
                if (atomic != null) {
                    MetricCatalogDTO.MetricLineage lineage = new MetricCatalogDTO.MetricLineage();
                    lineage.setMetricId(atomic.getId());
                    lineage.setMetricCode(atomic.getMetricCode());
                    lineage.setMetricName(atomic.getMetricName());
                    lineage.setRelationType("input");
                    lineages.add(lineage);
                }
            }
        }
        List<MetricDerivedRelation> derivedRels = derivedRelationMapper.selectList(
                new LambdaQueryWrapper<MetricDerivedRelation>().eq(MetricDerivedRelation::getAtomicMetricId, id));
        if (!derivedRels.isEmpty()) {
            Set<Long> derivedIds = derivedRels.stream()
                    .map(MetricDerivedRelation::getDerivedMetricId).collect(Collectors.toSet());
            Map<Long, MetricDefinition> derivedMap = metricMapper.selectBatchIds(derivedIds)
                    .stream().collect(Collectors.toMap(MetricDefinition::getId, m -> m));
            for (MetricDerivedRelation rel : derivedRels) {
                MetricDefinition derived = derivedMap.get(rel.getDerivedMetricId());
                if (derived != null) {
                    MetricCatalogDTO.MetricLineage lineage = new MetricCatalogDTO.MetricLineage();
                    lineage.setMetricId(derived.getId());
                    lineage.setMetricCode(derived.getMetricCode());
                    lineage.setMetricName(derived.getMetricName());
                    lineage.setRelationType("output");
                    lineages.add(lineage);
                }
            }
        }
        profile.setLineages(lineages);

        MetricCatalogDTO.MetricConsumption consumption = new MetricCatalogDTO.MetricConsumption();
        consumption.setViewCount(dto.getViewCount());
        consumption.setSubscribeCount(dto.getSubscribeCount());
        consumption.setApiCallCount(queryApiCallCount(id, dto.getMetricCode()));
        consumption.setReportCount(queryReportCount(id));
        consumption.setTrend(queryConsumptionTrend(id, dto.getMetricCode()));
        profile.setConsumption(consumption);

        List<MetricCatalogDTO.MetricVersion> versions = queryVersionHistory(id, dto);
        profile.setVersions(versions);

        return profile;
    }

    @Override
    public MetricCatalogStatisticsDTO getStatistics() {
        MetricCatalogStatisticsDTO dto = new MetricCatalogStatisticsDTO();
        Long total = metricMapper.selectCount(new LambdaQueryWrapper<>());
        Long atomic = metricMapper.selectCount(new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getMetricType, BusinessConstants.MetricDefaults.TYPE_ATOMIC));
        Long derived = metricMapper.selectCount(new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getMetricType, BusinessConstants.MetricDefaults.TYPE_DERIVED));
        Long active = metricMapper.selectCount(new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getLifecycle, "running"));
        Long planning = metricMapper.selectCount(new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getLifecycle, "planning"));
        Long deprecated = metricMapper.selectCount(new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getLifecycle, "deprecated"));

        dto.setTotalMetrics(total);
        dto.setAtomicCount(atomic);
        dto.setDerivedCount(derived);
        dto.setActiveCount(active);
        dto.setPlanningCount(planning);
        dto.setDeprecatedCount(deprecated);
        dto.setDomains(listBusinessDomains());
        dto.setCategories(listCategories());

        return dto;
    }

    @Override
    public List<String> listBusinessDomains() {
        List<MetricDefinition> metrics = metricMapper.selectList(
                new LambdaQueryWrapper<MetricDefinition>().select(MetricDefinition::getBusinessDomain).isNotNull(MetricDefinition::getBusinessDomain));
        return metrics.stream().map(MetricDefinition::getBusinessDomain).distinct().collect(Collectors.toList());
    }

    @Override
    public List<String> listCategories() {
        List<MetricDefinition> metrics = metricMapper.selectList(
                new LambdaQueryWrapper<MetricDefinition>().select(MetricDefinition::getCategory).isNotNull(MetricDefinition::getCategory));
        return metrics.stream().map(MetricDefinition::getCategory).distinct().collect(Collectors.toList());
    }

    private MetricDTO convertToSimpleDTO(MetricDefinition metric, Map<Long, List<MetricTagRelation>> tagRelMap) {
        MetricDTO dto = new MetricDTO();
        dto.setId(metric.getId());
        dto.setMetricCode(metric.getMetricCode());
        dto.setMetricName(metric.getMetricName());
        dto.setAliasName(metric.getAliasName());
        dto.setMetricType(metric.getMetricType());
        dto.setBusinessDomain(metric.getBusinessDomain());
        dto.setCategory(metric.getCategory());
        dto.setLifecycle(metric.getLifecycle());
        dto.setDataReliability(metric.getDataReliability());
        dto.setUnit(metric.getUnit());
        dto.setViewCount(metric.getViewCount());
        dto.setSubscribeCount(metric.getSubscribeCount());
        dto.setStatus(metric.getStatus());
        dto.setCreatedAt(metric.getCreatedAt());

        List<MetricTagRelation> tagRels = tagRelMap.getOrDefault(metric.getId(), Collections.emptyList());
        if (!tagRels.isEmpty()) {
            dto.setTagIds(tagRels.stream().map(MetricTagRelation::getTagId).collect(Collectors.toList()));
        }

        return dto;
    }

    private List<MetricCatalogDTO.MetricVersion> queryVersionHistory(Long metricId, MetricDTO dto) {
        List<MetricVersion> versionEntities = metricVersionMapper.selectList(
                new LambdaQueryWrapper<MetricVersion>()
                        .eq(MetricVersion::getMetricId, metricId)
                        .orderByDesc(MetricVersion::getCreatedAt));

        if (!versionEntities.isEmpty()) {
            return versionEntities.stream().map(v -> {
                MetricCatalogDTO.MetricVersion ver = new MetricCatalogDTO.MetricVersion();
                ver.setVersion(v.getVersionNumber());
                ver.setChangeLog(v.getChangeDescription() != null ? v.getChangeDescription() : v.getVersionDesc());
                ver.setOperator(v.getCreatedByName());
                ver.setCreatedAt(v.getCreatedAt());
                return ver;
            }).collect(Collectors.toList());
        }

        List<MetricCatalogDTO.MetricVersion> versions = new ArrayList<>();
        MetricCatalogDTO.MetricVersion v1 = new MetricCatalogDTO.MetricVersion();
        v1.setVersion(dto.getCurrentVersion() != null ? dto.getCurrentVersion() : "1.0.0");
        v1.setChangeLog("初始版本");
        v1.setOperator(dto.getTechnicalOwner());
        v1.setCreatedAt(dto.getCreatedAt());
        versions.add(v1);
        return versions;
    }

    private int queryApiCallCount(Long metricId, String metricCode) {
        try {
            Integer count = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM audit_log WHERE target_object LIKE CONCAT('%', ?, '%') OR detail LIKE CONCAT('%', ?, '%')",
                    Integer.class, metricCode, metricCode);
            return count != null ? count : 0;
        } catch (Exception e) {
            log.warn("Failed to query apiCallCount for metric {}: {}", metricId, e.getMessage());
            return 0;
        }
    }

    private int queryReportCount(Long metricId) {
        try {
            Long count = metricReportMapper.selectCount(
                    new LambdaQueryWrapper<MetricReport>()
                            .like(MetricReport::getMetricIds, String.valueOf(metricId)));
            return count != null ? count.intValue() : 0;
        } catch (Exception e) {
            log.warn("Failed to query reportCount for metric {}: {}", metricId, e.getMessage());
            return 0;
        }
    }

    private List<MetricCatalogDTO.MetricConsumption.ConsumptionTrend> queryConsumptionTrend(Long metricId, String metricCode) {
        try {
            String startDate = LocalDate.now().minusDays(30).format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
            String sql = "SELECT stat_date, metric_value FROM metric_value_daily " +
                    "WHERE (metric_name LIKE CONCAT('%', ?, '%') OR metric_code LIKE CONCAT('%', ?, '%')) " +
                    "AND stat_date >= ? " +
                    "GROUP BY stat_date ORDER BY stat_date ASC LIMIT 30";
            List<Map<String, Object>> rows = jdbcTemplate.queryForList(sql, metricCode, metricCode, startDate);
            return rows.stream().map(row -> {
                MetricCatalogDTO.MetricConsumption.ConsumptionTrend trend = new MetricCatalogDTO.MetricConsumption.ConsumptionTrend();
                trend.setDate(String.valueOf(row.get("stat_date")));
                trend.setViews(row.get("metric_value") != null ? ((Number) row.get("metric_value")).intValue() : 0);
                trend.setApiCalls(0);
                return trend;
            }).collect(Collectors.toList());
        } catch (Exception e) {
            log.warn("Failed to query consumption trend for metric {}: {}", metricId, e.getMessage());
            return new ArrayList<>();
        }
    }
}
