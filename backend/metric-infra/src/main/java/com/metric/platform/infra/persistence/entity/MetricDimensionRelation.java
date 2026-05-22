package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

@Data
@TableName("metric_dimension_relation")
public class MetricDimensionRelation {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long metricId;
    private Long dimensionId;
}
