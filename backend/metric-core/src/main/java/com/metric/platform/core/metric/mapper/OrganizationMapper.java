package com.metric.platform.core.metric.mapper;

import com.metric.platform.core.metric.dto.OrganizationDTO;
import com.metric.platform.infra.persistence.entity.MetricOrganization;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface OrganizationMapper {
    OrganizationDTO toDTO(MetricOrganization entity);
}
