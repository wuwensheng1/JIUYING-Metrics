package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("metric_report")
public class MetricReport {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String name;
    private String type;
    private String metricIds;
    private String frequency;
    private String pushMethods;
    private String status;
    private LocalDateTime generatedAt;
    private String content;
    @TableLogic
    private Integer deleted;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
