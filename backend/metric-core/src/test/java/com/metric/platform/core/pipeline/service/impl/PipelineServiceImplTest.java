package com.metric.platform.core.pipeline.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.config.service.ConfigService;
import com.metric.platform.core.datasource.service.DorisService;
import com.metric.platform.core.pipeline.dto.PipelineDTO;
import com.metric.platform.core.schedule.service.DolphinSchedulerService;
import com.metric.platform.infra.persistence.entity.ScheduleTask;
import com.metric.platform.infra.persistence.mapper.DataSourceMapper;
import com.metric.platform.infra.persistence.mapper.ScheduleLogMapper;
import com.metric.platform.infra.persistence.mapper.ScheduleTaskMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class PipelineServiceImplTest {

    @Mock
    private DorisService dorisService;

    @Mock
    private DolphinSchedulerService dolphinSchedulerService;

    @Mock
    private ConfigService configService;

    @Mock
    private DataSourceMapper dataSourceMapper;

    @Mock
    private ScheduleTaskMapper scheduleTaskMapper;

    @Mock
    private ScheduleLogMapper scheduleLogMapper;

    private PipelineServiceImpl pipelineService;

    @BeforeEach
    void setUp() {
        pipelineService = new PipelineServiceImpl(
                null, dorisService, dolphinSchedulerService,
                configService, dataSourceMapper, scheduleTaskMapper, scheduleLogMapper);
    }

    @Test
    void listPipelines_returnsPaginatedResults() {
        ScheduleTask task = new ScheduleTask();
        task.setId(1L);
        task.setTaskName("测试管道");
        task.setTaskType("data_pipeline");
        task.setStatus("stopped");
        task.setConfig("{\"sourceQuery\":\"SELECT 1\",\"targetTable\":\"test_table\"}");

        Page<ScheduleTask> page = new Page<>(1, 20);
        page.setRecords(List.of(task));
        page.setTotal(1);

        Mockito.when(scheduleTaskMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);

        PageResult<PipelineDTO.PipelineDefinition> result = pipelineService.listPipelines(1, 20);

        Assertions.assertEquals(1, result.getTotal());
        Assertions.assertEquals("测试管道", result.getRecords().get(0).getName());
    }

    @Test
    void getById_whenNotPipeline_throws404() {
        ScheduleTask task = new ScheduleTask();
        task.setId(1L);
        task.setTaskType("quality_check");

        Mockito.when(scheduleTaskMapper.selectById(1L)).thenReturn(task);

        Assertions.assertThrows(BusinessException.class, () -> pipelineService.getById(1L));
    }

    @Test
    void getById_whenNotFound_throws404() {
        Mockito.when(scheduleTaskMapper.selectById(999L)).thenReturn(null);

        Assertions.assertThrows(BusinessException.class, () -> pipelineService.getById(999L));
    }

    @Test
    void create_withValidRequest_succeeds() {
        PipelineDTO.CreatePipelineRequest request = new PipelineDTO.CreatePipelineRequest();
        request.setName("新管道");
        request.setSourceQuery("SELECT * FROM test");
        request.setTargetTable("target_table");
        request.setDataSourceId(1L);
        request.setCronExpression("0 0 2 * * ?");

        Mockito.when(scheduleTaskMapper.insert(Mockito.any(ScheduleTask.class))).thenReturn(1);

        PipelineDTO.PipelineDefinition result = pipelineService.create(request);

        Assertions.assertEquals("新管道", result.getName());
        Mockito.verify(scheduleTaskMapper).insert(Mockito.any(ScheduleTask.class));
    }

    @Test
    void delete_whenRunning_throws409() {
        ScheduleTask task = new ScheduleTask();
        task.setId(1L);
        task.setTaskType("data_pipeline");
        task.setStatus("running");

        Mockito.when(scheduleTaskMapper.selectById(1L)).thenReturn(task);

        BusinessException ex = Assertions.assertThrows(BusinessException.class, () -> pipelineService.delete(1L));
        Assertions.assertEquals(409, ex.getCode());
    }
}
