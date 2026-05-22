package com.metric.platform.core.alert.dto;

import lombok.Data;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
public class AlertDTO {

    @Data
    public static class AlertRuleDTO {
        private Long id;
        private String ruleName;
        private Long metricId;
        private String metricName;
        private String conditionType;
        private String operator;
        private BigDecimal threshold;
        private String level;
        private String notifyMethod;
        private String notifyUsers;
        private String status;
        private String config;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Data
    public static class CreateRequest {
        @NotBlank(message = "规则名称不能为空")
        private String ruleName;
        @NotNull(message = "指标ID不能为空")
        private Long metricId;
        private String metricName;
        @NotBlank(message = "条件类型不能为空")
        private String conditionType;
        @NotBlank(message = "比较运算符不能为空")
        private String operator;
        @NotNull(message = "阈值不能为空")
        private BigDecimal threshold;
        @NotBlank(message = "告警级别不能为空")
        private String level;
        private String notifyMethod;
        private String notifyUsers;
        private String status;
        private String config;
    }

    @Data
    public static class UpdateRequest {
        @NotBlank(message = "规则名称不能为空")
        private String ruleName;
        @NotNull(message = "指标ID不能为空")
        private Long metricId;
        private String metricName;
        @NotBlank(message = "条件类型不能为空")
        private String conditionType;
        @NotBlank(message = "比较运算符不能为空")
        private String operator;
        @NotNull(message = "阈值不能为空")
        private BigDecimal threshold;
        @NotBlank(message = "告警级别不能为空")
        private String level;
        private String notifyMethod;
        private String notifyUsers;
        private String status;
        private String config;
    }

    @Data
    public static class AlertHistoryDTO {
        private Long id;
        private Long ruleId;
        private String ruleName;
        private String metricName;
        private BigDecimal alertValue;
        private BigDecimal threshold;
        private String level;
        private String status;
        private String handler;
        private String handleNote;
        private LocalDateTime escalatedAt;
        private LocalDateTime alertTime;
        private LocalDateTime handleTime;
    }

    @Data
    public static class HistoryQueryRequest {
        private int page = 1;
        @Max(100)
        private int size = 20;
        private String status;
        private String level;
        private Long ruleId;
    }

    @Data
    public static class HandleRequest {
        @NotBlank(message = "处理状态不能为空")
        private String status;
        private String handler;
        private String handleNote;
    }

    @Data
    public static class BatchHandleRequest {
        private List<Long> alertIds;
        @NotBlank(message = "处理状态不能为空")
        private String status;
        private String handler;
        private String handleNote;
    }

    @Data
    public static class EscalationProcessRequest {
        @NotNull(message = "告警ID不能为空")
        private Long alertId;
        private String escalateToLevel;
        private String reason;
    }

    @Data
    public static class StatisticsDTO {
        private Long totalAlerts;
        private Long unhandledCount;
        private Long todayCount;
        private Map<String, Long> levelStats;
    }
}
