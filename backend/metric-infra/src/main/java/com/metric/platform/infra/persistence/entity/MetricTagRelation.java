package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

@Data
@TableName("metric_tag_relation")
public class MetricTagRelation {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long metricId;
    private Long tagId;
}
