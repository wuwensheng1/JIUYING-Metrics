package com.metric.platform.core.metric.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class OrganizationDTO {
    private Long id;
    private String orgCode;
    private String orgName;
    private Long parentId;
    private String parentName;
    private Integer orgLevel;
    private Integer sortOrder;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    public static class CreateRequest {
        @NotBlank(message = "组织编码不能为空")
        @Size(max = 64, message = "组织编码不能超过64字符")
        private String orgCode;
        @NotBlank(message = "组织名称不能为空")
        @Size(max = 128, message = "组织名称不能超过128字符")
        private String orgName;
        private Long parentId;
        private Integer orgLevel;
        private Integer sortOrder;
    }

    @Data
    public static class UpdateRequest {
        @Size(max = 128, message = "组织名称不能超过128字符")
        private String orgName;
        private Long parentId;
        private Integer orgLevel;
        private Integer sortOrder;
    }
}
