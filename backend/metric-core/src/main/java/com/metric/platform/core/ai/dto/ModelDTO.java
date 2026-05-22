package com.metric.platform.core.ai.dto;

import lombok.Data;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
public class ModelDTO {
    
    private Long id;
    private String modelName;
    private String modelType;
    private String version;
    private String status;
    private BigDecimal accuracy;
    private String description;
    private List<MetricBinding> metricBindings;
    private String creator;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    @Data
    public static class MetricBinding {
        private Long metricId;
        private String metricName;
        private String bindingType;
        private LocalDateTime boundAt;
    }
    
    @Data
    public static class CreateRequest {
        @NotBlank(message = "模型名称不能为空")
        private String modelName;
        @NotBlank(message = "模型类型不能为空")
        private String modelType;
        private String version;
        private String status;
        private BigDecimal accuracy;
        private String description;
        private String metricBindings;
        private String creator;
    }
    
    @Data
    public static class UpdateRequest {
        private String modelName;
        private String modelType;
        private String version;
        private String status;
        private BigDecimal accuracy;
        private String description;
        private String metricBindings;
    }
    
    @Data
    public static class BindMetricRequest {
        @NotNull(message = "指标ID不能为空")
        private Long metricId;
        @NotBlank(message = "绑定类型不能为空")
        private String bindingType;
    }
}
