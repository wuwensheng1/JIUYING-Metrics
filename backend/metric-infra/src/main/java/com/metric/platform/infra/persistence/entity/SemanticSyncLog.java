package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("semantic_sync_log")
public class SemanticSyncLog {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String syncType;
    private String operation;
    private Long localId;
    private Long supersonicId;
    private String status;
    private String requestBody;
    private String responseBody;
    private String errorMsg;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
}
