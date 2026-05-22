package com.metric.platform.core.notification.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.notification.dto.NotificationDTO;
import com.metric.platform.infra.persistence.entity.Notification;
import com.metric.platform.infra.persistence.mapper.NotificationMapper;
import com.metric.platform.infra.persistence.mapper.PushChannelMapper;
import com.metric.platform.infra.persistence.mapper.PushRuleMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class NotificationServiceImplTest {

    @Mock
    private NotificationMapper notificationMapper;

    @Mock
    private PushRuleMapper pushRuleMapper;

    @Mock
    private PushChannelMapper pushChannelMapper;

    @InjectMocks
    private NotificationServiceImpl notificationService;

    @Test
    void listNotifications_returnsPaginatedResults() {
        Notification notification = new Notification();
        notification.setId(1L);
        notification.setTitle("告警通知");
        notification.setContent("指标超出阈值");
        notification.setType("alert");
        notification.setLevel("warning");
        notification.setIsRead(0);

        Page<Notification> page = new Page<>(1, 20);
        page.setRecords(List.of(notification));
        page.setTotal(1);

        Mockito.when(notificationMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);

        NotificationDTO.QueryRequest request = new NotificationDTO.QueryRequest();
        request.setPage(1);
        request.setSize(20);

        PageResult<NotificationDTO> result = notificationService.listNotifications(request);

        Assertions.assertEquals(1, result.getRecords().size());
        Assertions.assertEquals("告警通知", result.getRecords().get(0).getTitle());
        Assertions.assertEquals(1, result.getTotal());
    }

    @Test
    void markAsRead_withExistingId_succeeds() {
        Notification notification = new Notification();
        notification.setId(1L);
        notification.setTitle("告警通知");
        notification.setIsRead(0);

        Mockito.when(notificationMapper.selectById(1L)).thenReturn(notification);
        Mockito.when(notificationMapper.updateById(Mockito.any(Notification.class))).thenReturn(1);

        notificationService.markAsRead(1L);

        Assertions.assertEquals(1, notification.getIsRead());
        Mockito.verify(notificationMapper).updateById(Mockito.any(Notification.class));
    }
}
