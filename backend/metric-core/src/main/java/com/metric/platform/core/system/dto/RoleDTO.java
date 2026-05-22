package com.metric.platform.core.system.dto;

import lombok.Data;

import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class RoleDTO {
    private Long id;
    private String roleCode;
    private String roleName;
    private String description;
    private LocalDateTime createdAt;
    private List<String> permissions;

    @Data
    public static class CreateRequest {
        private String roleCode;
        private String roleName;
        private String description;
        private List<Long> permissionIds;
    }

    @Data
    public static class UpdateRequest {
        @NotBlank(message = "角色名称不能为空")
        private String roleName;
        private String description;
        private List<Long> permissionIds;
    }
}
