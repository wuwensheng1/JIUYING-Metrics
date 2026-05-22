package com.metric.platform.core.system.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class AuditLogCreateRequest {
    @NotBlank(message = "模块不能为空")
    private String module;
    @NotBlank(message = "操作不能为空")
    private String action;
    private String description;
    private String targetType;
    private String targetId;
}
