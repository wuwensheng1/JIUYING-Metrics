package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("metric_rating")
public class MetricRating {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long metricId;
    private Long userId;
    private String username;
    private Integer score;
    private String comment;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
}
