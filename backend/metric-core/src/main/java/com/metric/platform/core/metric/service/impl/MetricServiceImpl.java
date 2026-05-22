package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.event.EventPublisher;
import com.metric.platform.common.event.MetricCreatedEvent;
import com.metric.platform.common.event.MetricDeletedEvent;
import com.metric.platform.common.event.MetricUpdatedEvent;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.constants.BusinessConstants;
import com.metric.platform.core.metric.dto.MetricBriefDTO;
import com.metric.platform.core.metric.dto.MetricDTO;
import com.metric.platform.core.metric.dto.MetricRatingDTO;
import com.metric.platform.core.metric.mapper.MetricMapper;
import com.metric.platform.core.metric.service.MetricService;
import com.metric.platform.infra.persistence.entity.*;
import com.metric.platform.infra.persistence.mapper.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MetricServiceImpl implements MetricService {

    private final MetricDefinitionMapper metricMapper;
    private final MetricMapper metricStructMapper;
    private final MetricTagRelationMapper tagRelationMapper;
    private final MetricDimensionRelationMapper dimensionRelationMapper;
    private final MetricDerivedRelationMapper derivedRelationMapper;
    private final MetricTagMapper tagMapper;
    private final MetricDimensionMapper dimensionMapper;
    private final MetricApplyMapper metricApplyMapper;
    private final MetricRatingMapper ratingMapper;
    private final EventPublisher eventPublisher;

    @Override
    public PageResult<MetricDTO> listMetrics(MetricDTO.QueryRequest request) {
        LambdaQueryWrapper<MetricDefinition> wrapper = new LambdaQueryWrapper<>();

        if (StringUtils.hasText(request.getKeyword())) {
            wrapper.and(w -> w.like(MetricDefinition::getMetricCode, request.getKeyword())
                    .or().like(MetricDefinition::getMetricName, request.getKeyword())
                    .or().like(MetricDefinition::getAliasName, request.getKeyword())
                    .or().like(MetricDefinition::getDescription, request.getKeyword()));
        }
        if (StringUtils.hasText(request.getMetricType())) {
            wrapper.eq(MetricDefinition::getMetricType, request.getMetricType());
        }
        if (StringUtils.hasText(request.getBusinessDomain())) {
            wrapper.eq(MetricDefinition::getBusinessDomain, request.getBusinessDomain());
        }
        if (StringUtils.hasText(request.getLifecycle())) {
            wrapper.eq(MetricDefinition::getLifecycle, request.getLifecycle());
        }
        if (StringUtils.hasText(request.getCategory())) {
            wrapper.eq(MetricDefinition::getCategory, request.getCategory());
        }
        if (request.getTagId() != null) {
            List<Long> metricIds = tagRelationMapper.selectList(
                    new LambdaQueryWrapper<MetricTagRelation>().eq(MetricTagRelation::getTagId, request.getTagId()))
                    .stream().map(MetricTagRelation::getMetricId).collect(Collectors.toList());
            if (metricIds.isEmpty()) {
                return new PageResult<>(new ArrayList<>(), 0, request.getPage(), request.getSize());
            }
            wrapper.in(MetricDefinition::getId, metricIds);
        }
        if (request.getDimensionId() != null) {
            List<Long> metricIds = dimensionRelationMapper.selectList(
                    new LambdaQueryWrapper<MetricDimensionRelation>().eq(MetricDimensionRelation::getDimensionId, request.getDimensionId()))
                    .stream().map(MetricDimensionRelation::getMetricId).collect(Collectors.toList());
            if (metricIds.isEmpty()) {
                return new PageResult<>(new ArrayList<>(), 0, request.getPage(), request.getSize());
            }
            wrapper.in(MetricDefinition::getId, metricIds);
        }

        if (StringUtils.hasText(request.getSortBy())) {
            if ("asc".equalsIgnoreCase(request.getSortOrder())) {
                wrapper.orderByAsc(MetricDefinition::getCreatedAt);
            } else {
                wrapper.orderByDesc(MetricDefinition::getCreatedAt);
            }
        } else {
            wrapper.orderByDesc(MetricDefinition::getCreatedAt);
        }

        Page<MetricDefinition> pageResult = metricMapper.selectPage(
                new Page<>(request.getPage(), request.getSize()), wrapper);

        List<MetricDTO> dtos = batchConvertToDTO(pageResult.getRecords());
        return new PageResult<>(dtos, pageResult.getTotal(), request.getPage(), request.getSize());
    }

    @Override
    public MetricDTO getMetricById(Long id) {
        MetricDefinition metric = metricMapper.selectById(id);
        if (metric == null) throw new BusinessException(404, "指标不存在");
        return convertToDTO(metric);
    }

    @Override
    @Transactional
    public void createMetric(MetricDTO.CreateRequest request) {
        Long count = metricMapper.selectCount(
                new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getMetricCode, request.getMetricCode()));
        if (count > 0) throw new BusinessException("指标编码已存在: " + request.getMetricCode());

        MetricDefinition metric = metricStructMapper.toEntity(request);
        if (metric.getMetricType() == null) metric.setMetricType(BusinessConstants.MetricDefaults.TYPE_ATOMIC);
        if (metric.getLifecycle() == null) metric.setLifecycle(BusinessConstants.MetricDefaults.LIFECYCLE_PLANNING);
        if (metric.getDataReliability() == null) metric.setDataReliability(BusinessConstants.MetricDefaults.DATA_RELIABILITY_MEDIUM);
        metric.setViewCount(0);
        metric.setSubscribeCount(0);
        metric.setStatus(BusinessConstants.MetricDefaults.STATUS_ACTIVE);
        metricMapper.insert(metric);
        eventPublisher.publish("metric-events", new MetricCreatedEvent(metric.getId(), metric.getMetricCode(), metric.getMetricName(), metric.getMetricType()));

        saveRelations(metric.getId(), request.getTagIds(), request.getDimensionIds(), request.getRelatedAtomicMetricIds());
    }

    @Override
    @Transactional
    public void updateMetric(Long id, MetricDTO.UpdateRequest request) {
        MetricDefinition metric = metricMapper.selectById(id);
        if (metric == null) throw new BusinessException(404, "指标不存在");

        if (request.getMetricName() != null) metric.setMetricName(request.getMetricName());
        if (request.getAliasName() != null) metric.setAliasName(request.getAliasName());
        if (request.getBusinessDomain() != null) metric.setBusinessDomain(request.getBusinessDomain());
        if (request.getTimePeriod() != null) metric.setTimePeriod(request.getTimePeriod());
        if (request.getOrganization() != null) metric.setOrganization(request.getOrganization());
        if (request.getDevice() != null) metric.setDevice(request.getDevice());
        if (request.getEquipment() != null) metric.setEquipment(request.getEquipment());
        if (request.getSqlQuery() != null) metric.setSqlQuery(request.getSqlQuery());
        if (request.getSqlCalculate() != null) metric.setSqlCalculate(request.getSqlCalculate());
        if (request.getCategory() != null) metric.setCategory(request.getCategory());
        if (request.getDescription() != null) metric.setDescription(request.getDescription());
        if (request.getUnit() != null) metric.setUnit(request.getUnit());
        if (request.getLifecycle() != null) metric.setLifecycle(request.getLifecycle());
        if (request.getDataReliability() != null) metric.setDataReliability(request.getDataReliability());
        if (request.getBusinessOwner() != null) metric.setBusinessOwner(request.getBusinessOwner());
        if (request.getTechnicalOwner() != null) metric.setTechnicalOwner(request.getTechnicalOwner());
        if (request.getDataSteward() != null) metric.setDataSteward(request.getDataSteward());
        metricMapper.updateById(metric);
        eventPublisher.publish("metric-events", new MetricUpdatedEvent(id, metric.getMetricCode(), null));

        if (request.getTagIds() != null) {
            tagRelationMapper.delete(new LambdaQueryWrapper<MetricTagRelation>().eq(MetricTagRelation::getMetricId, id));
            for (Long tagId : request.getTagIds()) {
                MetricTagRelation rel = new MetricTagRelation();
                rel.setMetricId(id);
                rel.setTagId(tagId);
                tagRelationMapper.insert(rel);
            }
        }
        if (request.getDimensionIds() != null) {
            dimensionRelationMapper.delete(new LambdaQueryWrapper<MetricDimensionRelation>().eq(MetricDimensionRelation::getMetricId, id));
            for (Long dimId : request.getDimensionIds()) {
                MetricDimensionRelation rel = new MetricDimensionRelation();
                rel.setMetricId(id);
                rel.setDimensionId(dimId);
                dimensionRelationMapper.insert(rel);
            }
        }
        if (request.getRelatedAtomicMetricIds() != null && BusinessConstants.MetricDefaults.TYPE_DERIVED.equals(metric.getMetricType())) {
            derivedRelationMapper.delete(new LambdaQueryWrapper<MetricDerivedRelation>().eq(MetricDerivedRelation::getDerivedMetricId, id));
            for (Long atomicId : request.getRelatedAtomicMetricIds()) {
                MetricDerivedRelation rel = new MetricDerivedRelation();
                rel.setDerivedMetricId(id);
                rel.setAtomicMetricId(atomicId);
                derivedRelationMapper.insert(rel);
            }
        }
    }

    @Override
    @Transactional
    public void deleteMetric(Long id) {
        MetricDefinition metric = metricMapper.selectById(id);
        if (metric == null) throw new BusinessException(404, "指标不存在");
        metricMapper.deleteById(id);
        eventPublisher.publish("metric-events", new MetricDeletedEvent(id, metric.getMetricCode()));
        tagRelationMapper.delete(new LambdaQueryWrapper<MetricTagRelation>().eq(MetricTagRelation::getMetricId, id));
        dimensionRelationMapper.delete(new LambdaQueryWrapper<MetricDimensionRelation>().eq(MetricDimensionRelation::getMetricId, id));
        derivedRelationMapper.delete(new LambdaQueryWrapper<MetricDerivedRelation>()
                .eq(MetricDerivedRelation::getDerivedMetricId, id)
                .or().eq(MetricDerivedRelation::getAtomicMetricId, id));
    }

    @Override
    @Transactional
    public void batchClassify(MetricDTO.BatchClassifyRequest request) {
        List<Long> metricIds = request.getMetricIds();
        if (metricIds == null || metricIds.isEmpty()) return;

        LambdaUpdateWrapper<MetricDefinition> updateWrapper = new LambdaUpdateWrapper<>();
        updateWrapper.in(MetricDefinition::getId, metricIds);
        if (request.getBusinessDomain() != null) {
            updateWrapper.set(MetricDefinition::getBusinessDomain, request.getBusinessDomain());
        }
        if (request.getCategory() != null) {
            updateWrapper.set(MetricDefinition::getCategory, request.getCategory());
        }
        metricMapper.update(null, updateWrapper);
    }

    @Override
    @Transactional
    public void batchTag(MetricDTO.BatchTagRequest request) {
        for (Long metricId : request.getMetricIds()) {
            if (Boolean.TRUE.equals(request.getReplace())) {
                tagRelationMapper.delete(new LambdaQueryWrapper<MetricTagRelation>().eq(MetricTagRelation::getMetricId, metricId));
            }
            if (request.getTagIds() != null) {
                for (Long tagId : request.getTagIds()) {
                    Long exists = tagRelationMapper.selectCount(
                            new LambdaQueryWrapper<MetricTagRelation>()
                                    .eq(MetricTagRelation::getMetricId, metricId)
                                    .eq(MetricTagRelation::getTagId, tagId));
                    if (exists == 0) {
                        MetricTagRelation rel = new MetricTagRelation();
                        rel.setMetricId(metricId);
                        rel.setTagId(tagId);
                        tagRelationMapper.insert(rel);
                    }
                }
            }
        }
    }

    @Override
    @Transactional
    public void batchDelete(List<Long> ids) {
        for (Long id : ids) {
            deleteMetric(id);
        }
    }

    @Override
    @Transactional
    public void updateLifecycle(Long id, MetricDTO.LifecycleRequest request) {
        MetricDefinition metric = metricMapper.selectById(id);
        if (metric == null) throw new BusinessException(404, "指标不存在");
        metric.setLifecycle(request.getLifecycle());
        metricMapper.updateById(metric);
    }

    @Override
    public void incrementViewCount(Long id) {
        metricMapper.update(null, new LambdaUpdateWrapper<MetricDefinition>()
                .eq(MetricDefinition::getId, id)
                .setSql("view_count = view_count + 1"));
    }

    @Override
    public void incrementSubscribeCount(Long id) {
        metricMapper.update(null, new LambdaUpdateWrapper<MetricDefinition>()
                .eq(MetricDefinition::getId, id)
                .setSql("subscribe_count = subscribe_count + 1"));
    }

    @Override
    public List<MetricBriefDTO> getHotMetrics(int topN) {
        List<Map<String, Object>> applyCounts = metricApplyMapper.countApprovedByMetricId(topN * 2);

        List<MetricBriefDTO> result = new ArrayList<>();

        for (Map<String, Object> row : applyCounts) {
            Long metricId = ((Number) row.get("metric_id")).longValue();
            int applyCount = ((Number) row.get("apply_count")).intValue();

            MetricDefinition metric = metricMapper.selectById(metricId);
            if (metric != null) {
                int viewCount = metric.getViewCount() != null ? metric.getViewCount() : 0;
                int subscribeCount = metric.getSubscribeCount() != null ? metric.getSubscribeCount() : 0;
                int score = applyCount * BusinessConstants.HotMetricWeights.APPLY_WEIGHT + viewCount * BusinessConstants.HotMetricWeights.VIEW_WEIGHT + subscribeCount * BusinessConstants.HotMetricWeights.SUBSCRIBE_WEIGHT;

                MetricBriefDTO dto = new MetricBriefDTO();
                dto.setId(metric.getId());
                dto.setMetricCode(metric.getMetricCode());
                dto.setMetricName(metric.getMetricName());
                dto.setBusinessDomain(metric.getBusinessDomain());
                dto.setScore(score);
                result.add(dto);
            }
        }

        result.sort((a, b) -> b.getScore().compareTo(a.getScore()));
        return result.stream().limit(topN).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public MetricRatingDTO submitRating(Long metricId, Long userId, String username, MetricRatingDTO.SubmitRequest request) {
        MetricDefinition metric = metricMapper.selectById(metricId);
        if (metric == null) throw new BusinessException(404, "指标不存在");

        MetricRating existingRating = ratingMapper.selectOne(
                new LambdaQueryWrapper<MetricRating>()
                        .eq(MetricRating::getMetricId, metricId)
                        .eq(MetricRating::getUserId, userId));

        if (existingRating != null) {
            existingRating.setScore(request.getScore());
            if (request.getComment() != null) existingRating.setComment(request.getComment());
            ratingMapper.updateById(existingRating);
            return convertRatingToDTO(existingRating);
        }

        MetricRating rating = new MetricRating();
        rating.setMetricId(metricId);
        rating.setUserId(userId);
        rating.setUsername(username);
        rating.setScore(request.getScore());
        rating.setComment(request.getComment());
        ratingMapper.insert(rating);
        return convertRatingToDTO(rating);
    }

    private void saveRelations(Long metricId, List<Long> tagIds, List<Long> dimensionIds, List<Long> relatedAtomicMetricIds) {
        if (tagIds != null && !tagIds.isEmpty()) {
            Set<Long> existingTagIds = tagRelationMapper.selectList(
                    new LambdaQueryWrapper<MetricTagRelation>()
                            .eq(MetricTagRelation::getMetricId, metricId)
                            .in(MetricTagRelation::getTagId, tagIds))
                    .stream().map(MetricTagRelation::getTagId).collect(Collectors.toSet());
            List<MetricTagRelation> tagRels = new ArrayList<>();
            for (Long tagId : tagIds) {
                if (existingTagIds.contains(tagId)) continue;
                MetricTagRelation rel = new MetricTagRelation();
                rel.setMetricId(metricId);
                rel.setTagId(tagId);
                tagRels.add(rel);
            }
            for (MetricTagRelation rel : tagRels) {
                tagRelationMapper.insert(rel);
            }
        }
        if (dimensionIds != null && !dimensionIds.isEmpty()) {
            Set<Long> existingDimIds = dimensionRelationMapper.selectList(
                    new LambdaQueryWrapper<MetricDimensionRelation>()
                            .eq(MetricDimensionRelation::getMetricId, metricId)
                            .in(MetricDimensionRelation::getDimensionId, dimensionIds))
                    .stream().map(MetricDimensionRelation::getDimensionId).collect(Collectors.toSet());
            List<MetricDimensionRelation> dimRels = new ArrayList<>();
            for (Long dimId : dimensionIds) {
                if (existingDimIds.contains(dimId)) continue;
                MetricDimensionRelation rel = new MetricDimensionRelation();
                rel.setMetricId(metricId);
                rel.setDimensionId(dimId);
                dimRels.add(rel);
            }
            for (MetricDimensionRelation rel : dimRels) {
                dimensionRelationMapper.insert(rel);
            }
        }
        if (relatedAtomicMetricIds != null && !relatedAtomicMetricIds.isEmpty()) {
            Set<Long> existingAtomicIds = derivedRelationMapper.selectList(
                    new LambdaQueryWrapper<MetricDerivedRelation>()
                            .eq(MetricDerivedRelation::getDerivedMetricId, metricId)
                            .in(MetricDerivedRelation::getAtomicMetricId, relatedAtomicMetricIds))
                    .stream().map(MetricDerivedRelation::getAtomicMetricId).collect(Collectors.toSet());
            List<MetricDerivedRelation> derivedRels = new ArrayList<>();
            for (Long atomicId : relatedAtomicMetricIds) {
                if (existingAtomicIds.contains(atomicId)) continue;
                MetricDerivedRelation rel = new MetricDerivedRelation();
                rel.setDerivedMetricId(metricId);
                rel.setAtomicMetricId(atomicId);
                derivedRels.add(rel);
            }
            for (MetricDerivedRelation rel : derivedRels) {
                derivedRelationMapper.insert(rel);
            }
        }
    }

    private List<MetricDTO> batchConvertToDTO(List<MetricDefinition> metrics) {
        if (metrics.isEmpty()) return new ArrayList<>();

        List<Long> metricIds = metrics.stream().map(MetricDefinition::getId).collect(Collectors.toList());

        List<MetricTagRelation> allTagRels = tagRelationMapper.selectList(
                new LambdaQueryWrapper<MetricTagRelation>().in(MetricTagRelation::getMetricId, metricIds));
        Map<Long, List<Long>> metricToTagIds = allTagRels.stream()
                .collect(Collectors.groupingBy(MetricTagRelation::getMetricId,
                        Collectors.mapping(MetricTagRelation::getTagId, Collectors.toList())));

        Set<Long> allTagIdSet = allTagRels.stream().map(MetricTagRelation::getTagId).collect(Collectors.toSet());
        Map<Long, String> tagNameMap = allTagIdSet.isEmpty() ? Collections.emptyMap() :
                tagMapper.selectBatchIds(allTagIdSet).stream()
                        .collect(Collectors.toMap(MetricTag::getId, MetricTag::getTagName));

        List<MetricDimensionRelation> allDimRels = dimensionRelationMapper.selectList(
                new LambdaQueryWrapper<MetricDimensionRelation>().in(MetricDimensionRelation::getMetricId, metricIds));
        Map<Long, List<Long>> metricToDimIds = allDimRels.stream()
                .collect(Collectors.groupingBy(MetricDimensionRelation::getMetricId,
                        Collectors.mapping(MetricDimensionRelation::getDimensionId, Collectors.toList())));

        Set<Long> allDimIdSet = allDimRels.stream().map(MetricDimensionRelation::getDimensionId).collect(Collectors.toSet());
        Map<Long, String> dimNameMap = allDimIdSet.isEmpty() ? Collections.emptyMap() :
                dimensionMapper.selectBatchIds(allDimIdSet).stream()
                        .collect(Collectors.toMap(MetricDimension::getId, MetricDimension::getDimensionName));

        List<MetricDerivedRelation> allDerivedRels = derivedRelationMapper.selectList(
                new LambdaQueryWrapper<MetricDerivedRelation>().in(MetricDerivedRelation::getDerivedMetricId, metricIds));
        Map<Long, List<Long>> metricToAtomicIds = allDerivedRels.stream()
                .collect(Collectors.groupingBy(MetricDerivedRelation::getDerivedMetricId,
                        Collectors.mapping(MetricDerivedRelation::getAtomicMetricId, Collectors.toList())));

        List<MetricRating> allRatings = ratingMapper.selectList(
                new LambdaQueryWrapper<MetricRating>().in(MetricRating::getMetricId, metricIds));
        Map<Long, List<MetricRating>> metricToRatings = allRatings.stream()
                .collect(Collectors.groupingBy(MetricRating::getMetricId));

        return metrics.stream().map(metric -> {
            MetricDTO dto = metricStructMapper.toDTO(metric);

            List<Long> tagIds = metricToTagIds.getOrDefault(metric.getId(), Collections.emptyList());
            dto.setTagIds(tagIds);
            dto.setTagNames(tagIds.stream().map(tagNameMap::get).filter(Objects::nonNull).collect(Collectors.toList()));

            List<Long> dimIds = metricToDimIds.getOrDefault(metric.getId(), Collections.emptyList());
            dto.setDimensionIds(dimIds);
            dto.setDimensionNames(dimIds.stream().map(dimNameMap::get).filter(Objects::nonNull).collect(Collectors.toList()));

            if (BusinessConstants.MetricDefaults.TYPE_DERIVED.equals(metric.getMetricType())) {
                dto.setRelatedAtomicMetricIds(metricToAtomicIds.getOrDefault(metric.getId(), Collections.emptyList()));
            }

            List<MetricRating> ratings = metricToRatings.getOrDefault(metric.getId(), Collections.emptyList());
            if (!ratings.isEmpty()) {
                double avg = ratings.stream().mapToInt(MetricRating::getScore).average().orElse(0.0);
                dto.setRating(java.math.BigDecimal.valueOf(avg).setScale(1, java.math.RoundingMode.HALF_UP));
                dto.setRatingCount(ratings.size());
            } else {
                dto.setRatingCount(0);
            }

            return dto;
        }).collect(Collectors.toList());
    }

    private MetricDTO convertToDTO(MetricDefinition metric) {
        MetricDTO dto = metricStructMapper.toDTO(metric);

        List<MetricTagRelation> tagRels = tagRelationMapper.selectList(
                new LambdaQueryWrapper<MetricTagRelation>().eq(MetricTagRelation::getMetricId, metric.getId()));
        if (!tagRels.isEmpty()) {
            List<Long> tagIds = tagRels.stream().map(MetricTagRelation::getTagId).collect(Collectors.toList());
            dto.setTagIds(tagIds);
            dto.setTagNames(tagMapper.selectBatchIds(tagIds).stream()
                    .map(MetricTag::getTagName).collect(Collectors.toList()));
        }

        List<MetricDimensionRelation> dimRels = dimensionRelationMapper.selectList(
                new LambdaQueryWrapper<MetricDimensionRelation>().eq(MetricDimensionRelation::getMetricId, metric.getId()));
        if (!dimRels.isEmpty()) {
            List<Long> dimIds = dimRels.stream().map(MetricDimensionRelation::getDimensionId).collect(Collectors.toList());
            dto.setDimensionIds(dimIds);
            dto.setDimensionNames(dimensionMapper.selectBatchIds(dimIds).stream()
                    .map(MetricDimension::getDimensionName).collect(Collectors.toList()));
        }

        if (BusinessConstants.MetricDefaults.TYPE_DERIVED.equals(metric.getMetricType())) {
            List<MetricDerivedRelation> derivedRels = derivedRelationMapper.selectList(
                    new LambdaQueryWrapper<MetricDerivedRelation>().eq(MetricDerivedRelation::getDerivedMetricId, metric.getId()));
            dto.setRelatedAtomicMetricIds(derivedRels.stream()
                    .map(MetricDerivedRelation::getAtomicMetricId).collect(Collectors.toList()));
        }

        List<MetricRating> ratings = ratingMapper.selectList(
                new LambdaQueryWrapper<MetricRating>().eq(MetricRating::getMetricId, metric.getId()));
        if (!ratings.isEmpty()) {
            double avg = ratings.stream().mapToInt(MetricRating::getScore).average().orElse(0.0);
            dto.setRating(java.math.BigDecimal.valueOf(avg).setScale(1, java.math.RoundingMode.HALF_UP));
            dto.setRatingCount(ratings.size());
        } else {
            dto.setRatingCount(0);
        }

        return dto;
    }

    private MetricRatingDTO convertRatingToDTO(MetricRating rating) {
        MetricRatingDTO dto = new MetricRatingDTO();
        dto.setId(rating.getId());
        dto.setMetricId(rating.getMetricId());
        dto.setUserId(rating.getUserId());
        dto.setUsername(rating.getUsername());
        dto.setScore(rating.getScore());
        dto.setComment(rating.getComment());
        dto.setCreatedAt(rating.getCreatedAt());
        if (rating.getMetricId() != null) {
            MetricDefinition metric = metricMapper.selectById(rating.getMetricId());
            if (metric != null) {
                dto.setMetricName(metric.getMetricName());
            }
        }
        return dto;
    }

    @Override
    public List<MetricRatingDTO> getMyRatings(Long userId) {
        List<MetricRating> ratings = ratingMapper.selectList(
                new LambdaQueryWrapper<MetricRating>()
                        .eq(MetricRating::getUserId, userId)
                        .orderByDesc(MetricRating::getCreatedAt));
        return ratings.stream().map(this::convertRatingToDTO).collect(java.util.stream.Collectors.toList());
    }
}
