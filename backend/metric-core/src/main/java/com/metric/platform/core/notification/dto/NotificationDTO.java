package com.metric.platform.core.notification.dto;

import lombok.Data;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

@Data
public class NotificationDTO {
    private Long id;
    private String title;
    private String content;
    private String type;
    private String level;
    private String sender;
    private Integer isRead;
    private Long recipientId;
    private String link;
    private LocalDateTime createdAt;

    @Data
    public static class CreateRequest {
        @NotBlank(message = "消息标题不能为空")
        private String title;
        @NotBlank(message = "消息内容不能为空")
        private String content;
        @NotBlank(message = "消息类型不能为空")
        private String type;
        private String level;
        private String sender;
        @NotNull(message = "接收人ID不能为空")
        private Long recipientId;
        private String link;
    }

    @Data
    public static class QueryRequest {
        private int page = 1;
        private int size = 20;
        private String type;
        private String level;
        private Integer isRead;
    }

    @Data
    public static class PushRuleItem {
        private Long id;
        private String ruleName;
        private String ruleType;
        private String field;
        private String operator;
        private String thresholdValue;
        private String targetQuery;
        private String pushChannels;
        private String pushUsers;
        private String status;
        private LocalDateTime lastExecutedAt;
        private LocalDateTime createdAt;
    }

    @Data
    public static class PushRuleCreateRequest {
        @NotBlank(message = "规则名称不能为空")
        private String ruleName;
        @NotBlank(message = "规则类型不能为空")
        private String ruleType;
        private String field;
        private String operator;
        private String thresholdValue;
        private String targetQuery;
        private String pushChannels;
        private String pushUsers;
    }

    @Data
    public static class PushRuleUpdateRequest {
        @NotBlank(message = "规则名称不能为空")
        private String ruleName;
        @NotBlank(message = "规则类型不能为空")
        private String ruleType;
        private String field;
        private String operator;
        private String thresholdValue;
        private String targetQuery;
        private String pushChannels;
        private String pushUsers;
        private String status;
    }

    @Data
    public static class PushChannelItem {
        private Long id;
        private String channelCode;
        private String channelName;
        private Integer enabled;
        private String config;
        private LocalDateTime createdAt;
    }

    @Data
    public static class PushChannelUpdateRequest {
        private Integer enabled;
        private String config;
    }
}
