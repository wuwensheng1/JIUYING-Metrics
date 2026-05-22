package com.metric.platform.core.metric.mapper;

import com.metric.platform.core.metric.dto.MetricDTO;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface MetricMapper {

    @Mapping(target = "tagIds", ignore = true)
    @Mapping(target = "tagNames", ignore = true)
    @Mapping(target = "dimensionIds", ignore = true)
    @Mapping(target = "dimensionNames", ignore = true)
    @Mapping(target = "relatedAtomicMetricIds", ignore = true)
    @Mapping(target = "rating", ignore = true)
    @Mapping(target = "ratingCount", ignore = true)
    @Mapping(target = "currentVersion", source = "currentVersion")
    MetricDTO toDTO(MetricDefinition entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "currentVersion", ignore = true)
    @Mapping(target = "viewCount", ignore = true)
    @Mapping(target = "subscribeCount", ignore = true)
    @Mapping(target = "status", ignore = true)
    @Mapping(target = "deleted", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    MetricDefinition toEntity(MetricDTO.CreateRequest request);
}
