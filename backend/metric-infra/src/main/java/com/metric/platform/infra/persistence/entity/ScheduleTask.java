package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("schedule_task")
public class ScheduleTask {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String taskName;
    private String taskType;
    private String cronExpression;
    private Long metricId;
    private Long dataSourceId;
    private Long dsProcessCode;
    private Long dsScheduleId;
    private String config;
    private String status;
    private LocalDateTime lastRunTime;
    private LocalDateTime nextRunTime;
    private String creator;
    @TableLogic
    private Integer deleted;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
