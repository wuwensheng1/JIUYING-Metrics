package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("metric_version")
public class MetricVersion {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long metricId;
    private String metricCode;
    private String metricName;
    private String versionNumber;
    private String versionDesc;
    private String changeDescription;
    private String snapshotData;
    private Long createdBy;
    private String createdByName;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
}
