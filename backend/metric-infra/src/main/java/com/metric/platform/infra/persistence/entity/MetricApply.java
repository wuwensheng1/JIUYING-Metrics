package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("metric_apply")
public class MetricApply {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long metricId;
    private Long applicantId;
    private String applicantName;
    private String applyReason;
    private String status;
    private Long approvalId;
    private String approverComment;
    private String rejectReason;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
