package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("quality_rule")
public class QualityRule {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String ruleName;
    private Long metricId;
    private String metricName;
    private String ruleType;
    private String frequency;
    private String status;
    private String config;
    @TableLogic
    private Integer deleted;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
