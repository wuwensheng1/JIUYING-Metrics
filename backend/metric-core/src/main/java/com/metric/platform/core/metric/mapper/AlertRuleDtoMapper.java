package com.metric.platform.core.metric.mapper;

import com.metric.platform.core.alert.dto.AlertDTO;
import com.metric.platform.infra.persistence.entity.AlertRule;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface AlertRuleDtoMapper {
    AlertDTO.AlertRuleDTO toDTO(AlertRule entity);
}
