package com.metric.platform.core.permission.dto;

import lombok.Data;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

@Data
public class DataPermissionDTO {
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
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    public static class CreateRequest {
        @NotBlank(message = "策略类型不能为空")
        private String policyType;
        @NotBlank(message = "策略名称不能为空")
        private String name;
        @NotNull(message = "角色ID不能为空")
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
    }

    @Data
    public static class UpdateRequest {
        @NotBlank(message = "策略类型不能为空")
        private String policyType;
        @NotBlank(message = "策略名称不能为空")
        private String name;
        @NotNull(message = "角色ID不能为空")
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
    }
}
