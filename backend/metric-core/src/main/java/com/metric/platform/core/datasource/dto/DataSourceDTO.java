package com.metric.platform.core.datasource.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class DataSourceDTO {
    private Long id;
    private String sourceName;
    private String sourceType;
    private String host;
    private Integer port;
    private String databaseName;
    private String username;
    private String status;
    private String description;
    private String extraConfig;
    private LocalDateTime lastTestTime;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    public static class CreateRequest {
        @jakarta.validation.constraints.NotBlank(message = "数据源名称不能为空")
        private String sourceName;
        @jakarta.validation.constraints.NotBlank(message = "数据源类型不能为空")
        private String sourceType;
        @jakarta.validation.constraints.NotBlank(message = "主机地址不能为空")
        private String host;
        private Integer port;
        private String databaseName;
        private String username;
        private String password;
        private String extraConfig;
        private String description;
    }

    @Data
    public static class UpdateRequest {
        @jakarta.validation.constraints.NotBlank(message = "数据源名称不能为空")
        private String sourceName;
        private String sourceType;
        @jakarta.validation.constraints.NotBlank(message = "主机地址不能为空")
        private String host;
        private Integer port;
        private String databaseName;
        private String username;
        private String password;
        private String extraConfig;
        private String description;
    }

    @Data
    public static class TestResult {
        private Boolean success;
        private String message;
        private Long responseTimeMs;
    }
}
