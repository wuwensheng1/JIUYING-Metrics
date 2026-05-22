package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("approval_request")
public class ApprovalRequest {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String title;
    private String type;
    private String status;
    private Long metricId;
    private String metricCode;
    private String metricName;
    private String content;
    private String reason;
    private Long applicantId;
    private String applicantName;
    private Long approverId;
    private String approverName;
    private String approveComment;
    private LocalDateTime approvedAt;
    private String approvalConfig;
    private Integer currentLevel;
    private Integer totalLevels;
    private String levelComments;
    private String escalationHistory;
    @TableLogic
    private Integer deleted;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
