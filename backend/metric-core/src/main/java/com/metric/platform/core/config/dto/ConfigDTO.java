package com.metric.platform.core.config.dto;

import lombok.Data;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class ConfigDTO {
    private Long id;
    private String configKey;
    private String configValue;
    private String configType;
    private String category;
    private String description;
    private Integer encrypted;
    private Integer sortOrder;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    public static class CategoryConfigs {
        private String category;
        private String categoryName;
        private List<ConfigDTO> configs;
    }

    @Data
    public static class UpdateRequest {
        @NotBlank(message = "配置值不能为空")
        private String configValue;
    }

    @Data
    public static class BatchUpdateRequest {
        @NotNull(message = "配置项列表不能为空")
        @Size(min = 1, message = "至少包含一个配置项")
        @Valid
        private List<ConfigItem> items;
    }

    @Data
    public static class ConfigItem {
        @NotBlank(message = "配置键不能为空")
        private String configKey;
        @NotBlank(message = "配置值不能为空")
        private String configValue;
    }
}
