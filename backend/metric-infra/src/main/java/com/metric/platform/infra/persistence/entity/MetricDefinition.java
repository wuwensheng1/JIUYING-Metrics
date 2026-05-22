package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("metric_definition")
public class MetricDefinition {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String metricCode;
    private String metricName;
    private String aliasName;
    private String metricType;
    private String businessDomain;
    private String timePeriod;
    private String organization;
    private String device;
    private String equipment;
    private String sqlQuery;
    private String sqlCalculate;
    private String category;
    private String description;
    private String unit;
    private String lifecycle;
    private String dataReliability;
    private String businessOwner;
    private String technicalOwner;
    private String dataSteward;
    private String currentVersion;
    private Integer viewCount;
    private Integer subscribeCount;
    @TableField("status")
    private Integer status;
    @TableLogic
    private Integer deleted;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
