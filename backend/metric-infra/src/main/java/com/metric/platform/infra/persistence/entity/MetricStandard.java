package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("metric_standard")
public class MetricStandard {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String standardType;
    private String name;
    private String pattern;
    private String formula;
    private String caliberDesc;
    private String unit;
    private String example;
    private String description;
    private String status;
    @TableLogic
    private Integer deleted;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
