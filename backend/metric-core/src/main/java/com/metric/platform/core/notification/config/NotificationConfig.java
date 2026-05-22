package com.metric.platform.core.notification.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Data
@Configuration
@ConfigurationProperties(prefix = "notification")
public class NotificationConfig {

    private DingTalkConfig dingtalk = new DingTalkConfig();
    private WeComConfig wecom = new WeComConfig();
    private EmailConfig email = new EmailConfig();

    @Data
    public static class DingTalkConfig {
        private String webhook;
        private String secret;
    }

    @Data
    public static class WeComConfig {
        private String webhook;
    }

    @Data
    public static class EmailConfig {
        private String host;
        private int port = 587;
        private String username;
        private String password;
        private String from;
    }
}
