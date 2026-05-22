package com.metric.platform.core.schedule.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.config.service.ConfigService;
import com.metric.platform.infra.persistence.entity.ScheduleTask;
import com.metric.platform.infra.persistence.mapper.ScheduleTaskMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class DolphinSchedulerServiceImplTest {

    @Mock
    private ConfigService configService;

    @Mock
    private ScheduleTaskMapper scheduleTaskMapper;

    private DolphinSchedulerServiceImpl dolphinSchedulerService;

    @BeforeEach
    void setUp() {
        dolphinSchedulerService = new DolphinSchedulerServiceImpl(
                configService, scheduleTaskMapper, null, new ObjectMapper());
    }

    @Test
    void isAvailable_whenApiUrlNotConfigured_returnsFalse() {
        Mockito.when(configService.getValue("dolphinscheduler.api.url")).thenReturn(null);

        boolean result = dolphinSchedulerService.isAvailable();

        Assertions.assertFalse(result);
    }

    @Test
    void syncTaskToDolphinScheduler_whenTaskNotFound_throwsBusinessException() {
        Mockito.when(scheduleTaskMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> dolphinSchedulerService.syncTaskToDolphinScheduler(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void getApiUrl_whenNotConfigured_throwsBusinessException() {
        Mockito.when(configService.getValue("dolphinscheduler.api.url")).thenReturn(null);

        Assertions.assertThrows(BusinessException.class, () -> dolphinSchedulerService.listProjects());
    }

    @Test
    void isAvailable_whenApiUrlEmpty_returnsFalse() {
        Mockito.when(configService.getValue("dolphinscheduler.api.url")).thenReturn("");

        boolean result = dolphinSchedulerService.isAvailable();

        Assertions.assertFalse(result);
    }
}
