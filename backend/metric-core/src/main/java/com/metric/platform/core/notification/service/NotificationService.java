package com.metric.platform.core.notification.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.notification.dto.NotificationDTO;
import java.util.List;

public interface NotificationService {
    PageResult<NotificationDTO> listNotifications(NotificationDTO.QueryRequest request);
    NotificationDTO getById(Long id);
    void create(NotificationDTO.CreateRequest request);
    void markAsRead(Long id);
    void markAllAsRead();
    void delete(Long id);
    int getUnreadCount();
    List<NotificationDTO.PushRuleItem> listPushRules();
    void createPushRule(NotificationDTO.PushRuleCreateRequest request);
    void updatePushRule(Long id, NotificationDTO.PushRuleUpdateRequest request);
    void deletePushRule(Long id);
    void togglePushRule(Long id, String status);
    List<NotificationDTO.PushChannelItem> listPushChannels();
    void updatePushChannel(Long id, NotificationDTO.PushChannelUpdateRequest request);
}
