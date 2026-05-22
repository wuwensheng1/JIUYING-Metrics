package com.metric.platform.infra.persistence.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.metric.platform.infra.persistence.entity.UserMapping;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface UserMappingMapper extends BaseMapper<UserMapping> {
}
