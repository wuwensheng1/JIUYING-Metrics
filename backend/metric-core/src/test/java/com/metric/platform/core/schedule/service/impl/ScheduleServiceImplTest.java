package com.metric.platform.core.schedule.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.alert.service.AlertService;
import com.metric.platform.core.pipeline.service.PipelineService;
import com.metric.platform.core.quality.service.QualityService;
import com.metric.platform.core.report.service.ReportService;
import com.metric.platform.core.schedule.dto.ScheduleDTO;
import com.metric.platform.core.schedule.service.DolphinSchedulerService;
import com.metric.platform.core.semantic.service.SemanticSyncService;
import com.metric.platform.infra.persistence.entity.ScheduleTask;
import com.metric.platform.infra.persistence.mapper.ScheduleLogMapper;
import com.metric.platform.infra.persistence.mapper.ScheduleTaskMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class ScheduleServiceImplTest {

    @Mock
    private ScheduleTaskMapper scheduleTaskMapper;

    @Mock
    private ScheduleLogMapper scheduleLogMapper;

    @Mock
    private QualityService qualityService;

    @Mock
    private AlertService alertService;

    @Mock
    private ReportService reportService;

    @Mock
    private SemanticSyncService semanticSyncService;

    @Mock
    private DolphinSchedulerService dolphinSchedulerService;

    @Mock
    private PipelineService pipelineService;

    @InjectMocks
    private ScheduleServiceImpl scheduleService;

    @Test
    void listTasks_returnsPaginatedResults() {
        ScheduleTask task = new ScheduleTask();
        task.setId(1L);
        task.setTaskName("质量检测任务");
        task.setTaskType("quality_check");
        task.setCronExpression("0 0 0 * * ?");
        task.setStatus("stopped");

        Page<ScheduleTask> page = new Page<>(1, 20);
        page.setRecords(List.of(task));
        page.setTotal(1);

        Mockito.when(scheduleTaskMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);

        PageResult<ScheduleDTO.ScheduleTaskDTO> result = scheduleService.listTasks(1, 20);

        Assertions.assertEquals(1, result.getRecords().size());
        Assertions.assertEquals("质量检测任务", result.getRecords().get(0).getTaskName());
        Assertions.assertEquals("quality_check", result.getRecords().get(0).getTaskType());
        Assertions.assertEquals(1, result.getTotal());
    }

    @Test
    void createTask_withValidData_succeeds() {
        ScheduleDTO.CreateRequest request = new ScheduleDTO.CreateRequest();
        request.setTaskName("告警检测任务");
        request.setTaskType("alert_check");
        request.setCronExpression("0 0 0 * * ?");
        request.setCreator("admin");

        Mockito.when(scheduleTaskMapper.insert(Mockito.any(ScheduleTask.class))).thenReturn(1);

        scheduleService.create(request);

        Mockito.verify(scheduleTaskMapper).insert(Mockito.any(ScheduleTask.class));
    }

    @Test
    void deleteTask_withExistingId_succeeds() {
        ScheduleTask task = new ScheduleTask();
        task.setId(1L);
        task.setTaskName("待删除任务");
        task.setTaskType("quality_check");

        Mockito.when(scheduleTaskMapper.selectById(1L)).thenReturn(task);
        Mockito.when(scheduleTaskMapper.deleteById(1L)).thenReturn(1);

        scheduleService.delete(1L);

        Mockito.verify(scheduleTaskMapper).deleteById(1L);
    }
}
