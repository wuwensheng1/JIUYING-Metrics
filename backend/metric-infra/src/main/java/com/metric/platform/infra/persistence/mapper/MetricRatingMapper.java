package com.metric.platform.infra.persistence.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.metric.platform.infra.persistence.entity.MetricRating;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface MetricRatingMapper extends BaseMapper<MetricRating> {
}
