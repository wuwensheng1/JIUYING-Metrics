package com.metric.platform.core.report.dto;

import lombok.Data;

import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;

@Data
public class ReportDTO {
    private Long id;
    private String name;
    private String type;
    private String metricIds;
    private String frequency;
    private String pushMethods;
    private String status;
    private LocalDateTime generatedAt;
    private String content;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    public static class CreateRequest {
        @NotBlank(message = "报告名称不能为空")
        private String name;
        @NotBlank(message = "报告类型不能为空")
        private String type;
        private String metricIds;
        private String frequency;
        private String pushMethods;
        private String status;
    }

    @Data
    public static class UpdateRequest {
        @NotBlank(message = "报告名称不能为空")
        private String name;
        @NotBlank(message = "报告类型不能为空")
        private String type;
        private String metricIds;
        private String frequency;
        private String pushMethods;
        private String status;
    }
}
