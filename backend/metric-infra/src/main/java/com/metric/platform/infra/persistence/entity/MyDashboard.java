package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("my_dashboard")
public class MyDashboard {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String name;
    private Long userId;
    private String layout;
    private String cards;
    private String filters;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
