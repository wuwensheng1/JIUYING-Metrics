package com.metric.platform.core.standard.dto;

import lombok.Data;

import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;

@Data
public class StandardDTO {
    private Long id;
    private String standardType;
    private String name;
    private String pattern;
    private String formula;
    private String caliberDesc;
    private String unit;
    private String example;
    private String description;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    public static class CreateRequest {
        @NotBlank(message = "标准类型不能为空")
        private String standardType;
        @NotBlank(message = "标准名称不能为空")
        private String name;
        private String pattern;
        private String formula;
        private String caliberDesc;
        private String unit;
        private String example;
        private String description;
        private String status;
    }

    @Data
    public static class UpdateRequest {
        @NotBlank(message = "标准类型不能为空")
        private String standardType;
        @NotBlank(message = "标准名称不能为空")
        private String name;
        private String pattern;
        private String formula;
        private String caliberDesc;
        private String unit;
        private String example;
        private String description;
        private String status;
    }
}
