package com.metric.platform.core.metric.dto;

import lombok.Data;

import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class DimensionDTO {
    private Long id;
    private String dimensionCode;
    private String dimensionName;
    private String description;
    private Long parentId;
    private String parentName;
    private Integer sortOrder;
    private LocalDateTime createdAt;
    private List<DimensionDTO> children;

    @Data
    public static class CreateRequest {
        @NotBlank(message = "维度编码不能为空")
        private String dimensionCode;
        @NotBlank(message = "维度名称不能为空")
        private String dimensionName;
        private String description;
        private Long parentId;
        private Integer sortOrder;
    }

    @Data
    public static class UpdateRequest {
        @NotBlank(message = "维度名称不能为空")
        private String dimensionName;
        private String description;
        private Long parentId;
        private Integer sortOrder;
    }
}
