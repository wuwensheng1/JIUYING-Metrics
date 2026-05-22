package com.metric.platform.infra.persistence.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("data_permission_policy")
public class DataPermissionPolicy {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String policyType;
    private String name;
    private Long roleId;
    private String roleName;
    private Long metricId;
    private String metricName;
    private String filterField;
    private String filterOperator;
    private String filterValue;
    private String fieldName;
    private String maskRule;
    private String replaceValue;
    private String status;
    @TableLogic
    private Integer deleted;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
