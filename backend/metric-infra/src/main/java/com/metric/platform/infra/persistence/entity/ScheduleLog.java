package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("schedule_log")
public class ScheduleLog {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long taskId;
    private String status;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private Long durationMs;
    private String logContent;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
}
