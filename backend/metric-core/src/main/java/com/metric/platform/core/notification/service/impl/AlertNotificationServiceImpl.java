package com.metric.platform.core.notification.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.core.config.service.ConfigService;
import com.metric.platform.core.notification.service.AlertNotificationService;
import io.github.resilience4j.bulkhead.annotation.Bulkhead;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class AlertNotificationServiceImpl implements AlertNotificationService {

    private final ConfigService configService;
    private final JavaMailSender mailSender;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    @Value("${spring.mail.username:noreply@metric-platform.com}")
    private String defaultFromEmail;

    @Override
    public void sendAlert(Long alertId, String title, String content, List<String> channels) {
        if (channels == null || channels.isEmpty()) {
            log.warn("No notification channels configured for alert {}", alertId);
            return;
        }

        for (String channel : channels) {
            try {
                switch (channel.toLowerCase()) {
                    case "dingtalk":
                        String dingTalkWebhook = configService.getValue("dingtalk_webhook");
                        if (StringUtils.hasText(dingTalkWebhook)) {
                            sendDingTalk(dingTalkWebhook, formatMarkdown(title, content));
                        }
                        break;
                    case "wecom":
                        String weComWebhook = configService.getValue("wecom_webhook");
                        if (StringUtils.hasText(weComWebhook)) {
                            sendWeCom(weComWebhook, formatMarkdown(title, content));
                        }
                        break;
                    case "email":
                        String emailTo = configService.getValue("alert_email_to");
                        if (StringUtils.hasText(emailTo)) {
                            sendEmail(emailTo, title, content);
                        }
                        break;
                    default:
                        log.warn("Unknown notification channel: {}", channel);
                }
            } catch (Exception e) {
                log.error("Failed to send notification via {} for alert {}: {}", channel, alertId, e.getMessage());
            }
        }
    }

    @Override
    @CircuitBreaker(name = "notification", fallbackMethod = "notificationFallback")
    @Retry(name = "notification")
    @Bulkhead(name = "notification")
    public void sendDingTalk(String webhook, String content) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            Map<String, Object> body = new HashMap<>();
            body.put("msgtype", "markdown");

            Map<String, Object> markdown = new HashMap<>();
            markdown.put("title", "指标告警");
            markdown.put("text", content);
            body.put("markdown", markdown);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            restTemplate.postForEntity(webhook, request, String.class);
            log.info("DingTalk notification sent successfully");
        } catch (Exception e) {
            log.error("Failed to send DingTalk notification", e);
        }
    }

    @Override
    @CircuitBreaker(name = "notification", fallbackMethod = "notificationFallback")
    @Retry(name = "notification")
    @Bulkhead(name = "notification")
    public void sendWeCom(String webhook, String content) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            Map<String, Object> body = new HashMap<>();
            body.put("msgtype", "markdown");

            Map<String, Object> markdown = new HashMap<>();
            markdown.put("content", content);
            body.put("markdown", markdown);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            restTemplate.postForEntity(webhook, request, String.class);
            log.info("WeCom notification sent successfully");
        } catch (Exception e) {
            log.error("Failed to send WeCom notification: {}", e.getMessage());
        }
    }

    @Override
    public void sendEmail(String to, String subject, String content) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(defaultFromEmail);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(content);
            mailSender.send(message);
            log.info("Email notification sent to {}", to);
        } catch (Exception e) {
            log.error("Failed to send email notification", e);
        }
    }

    @Override
    public void sendByChannel(String channel, String target, String title, String content) {
        switch (channel.toLowerCase()) {
            case "dingtalk":
                sendDingTalk(target, formatMarkdown(title, content));
                break;
            case "wecom":
                sendWeCom(target, formatMarkdown(title, content));
                break;
            case "email":
                sendEmail(target, title, content);
                break;
            default:
                log.warn("Unknown channel type: {}", channel);
        }
    }

    private void notificationFallback(String webhook, String content, Throwable t) {
        log.error("Notification circuit breaker fallback triggered for webhook {}: {}", webhook, t.getMessage());
    }

    private String formatMarkdown(String title, String content) {
        return String.format("### %s\n\n%s", title, content);
    }
}
