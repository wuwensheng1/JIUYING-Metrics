package com.metric.platform.core.metric.dto;

import lombok.Data;

import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;

@Data
public class TagDTO {
    private Long id;
    private String tagCode;
    private String tagName;
    private String aliasName;
    private String description;
    private LocalDateTime createdAt;
    private Integer metricCount;

    @Data
    public static class CreateRequest {
        @NotBlank(message = "标签编码不能为空")
        private String tagCode;
        @NotBlank(message = "标签名称不能为空")
        private String tagName;
        private String aliasName;
        private String description;
    }

    @Data
    public static class UpdateRequest {
        @NotBlank(message = "标签名称不能为空")
        private String tagName;
        private String aliasName;
        private String description;
    }
}
