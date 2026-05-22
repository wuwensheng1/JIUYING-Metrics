package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("user_mapping")
public class UserMapping {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long localUserId;
    private String localUsername;
    private Long supersonicUserId;
    private String supersonicUsername;
    private String syncStatus;
    private String lastSyncError;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
