package com.metric.platform.core.notification.service;

import java.util.List;

public interface AlertNotificationService {
    void sendAlert(Long alertId, String title, String content, List<String> channels);
    void sendDingTalk(String webhook, String content);
    void sendWeCom(String webhook, String content);
    void sendEmail(String to, String subject, String content);
    void sendByChannel(String channel, String target, String title, String content);
}
