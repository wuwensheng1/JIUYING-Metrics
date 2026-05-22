package com.metric.platform.core.notification.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.core.config.service.ConfigService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class AlertNotificationServiceImplTest {

    @Mock
    private ConfigService configService;

    private AlertNotificationServiceImpl alertNotificationService;

    @BeforeEach
    void setUp() {
        alertNotificationService = new AlertNotificationServiceImpl(
                configService, null, null, new ObjectMapper());
    }

    @Test
    void sendAlert_withEmptyChannels_doesNothing() {
        alertNotificationService.sendAlert(1L, "测试告警", "指标异常", List.of());

        Mockito.verifyNoInteractions(configService);
    }

    @Test
    void sendAlert_withNullChannels_doesNothing() {
        alertNotificationService.sendAlert(1L, "测试告警", "指标异常", null);

        Mockito.verifyNoInteractions(configService);
    }

    @Test
    void sendAlert_withEmailChannel_noMailSender_logsWarning() {
        Mockito.when(configService.getValue("alert_email_to")).thenReturn("admin@test.com");

        Assertions.assertDoesNotThrow(() ->
                alertNotificationService.sendAlert(1L, "测试告警", "指标异常", List.of("email")));
    }

    @Test
    void sendAlert_withDingTalkChannel_noWebhook_skips() {
        Mockito.when(configService.getValue("dingtalk_webhook")).thenReturn(null);

        Assertions.assertDoesNotThrow(() ->
                alertNotificationService.sendAlert(1L, "测试告警", "指标异常", List.of("dingtalk")));
    }

    @Test
    void sendAlert_withWeComChannel_noWebhook_skips() {
        Mockito.when(configService.getValue("wecom_webhook")).thenReturn(null);

        Assertions.assertDoesNotThrow(() ->
                alertNotificationService.sendAlert(1L, "测试告警", "指标异常", List.of("wecom")));
    }
}
