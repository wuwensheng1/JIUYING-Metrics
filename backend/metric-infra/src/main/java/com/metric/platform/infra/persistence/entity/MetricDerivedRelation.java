package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

@Data
@TableName("metric_derived_relation")
public class MetricDerivedRelation {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long derivedMetricId;
    private Long atomicMetricId;
}
