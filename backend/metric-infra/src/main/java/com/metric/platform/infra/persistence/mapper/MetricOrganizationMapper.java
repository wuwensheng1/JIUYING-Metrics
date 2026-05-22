package com.metric.platform.infra.persistence.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.metric.platform.infra.persistence.entity.MetricOrganization;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface MetricOrganizationMapper extends BaseMapper<MetricOrganization> {
}
