package com.metric.platform.infra.persistence.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.metric.platform.infra.persistence.entity.MyDashboard;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface MyDashboardMapper extends BaseMapper<MyDashboard> {
}
