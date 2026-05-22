package com.metric.platform.infra.persistence.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.metric.platform.infra.persistence.entity.MetricApply;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import java.util.List;
import java.util.Map;

@Mapper
public interface MetricApplyMapper extends BaseMapper<MetricApply> {

    @Select("SELECT metric_id, COUNT(*) as apply_count " +
            "FROM metric_apply " +
            "WHERE status = 'approved' " +
            "GROUP BY metric_id " +
            "ORDER BY apply_count DESC " +
            "LIMIT #{topN}")
    List<Map<String, Object>> countApprovedByMetricId(int topN);
}
