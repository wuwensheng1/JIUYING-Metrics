package com.metric.platform.core.training.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.training.dto.TrainingDTO;
import com.metric.platform.infra.persistence.entity.TrainingTask;
import com.metric.platform.infra.persistence.mapper.TrainingTaskMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class TrainingServiceImplTest {

    @Mock
    private TrainingTaskMapper trainingTaskMapper;

    @InjectMocks
    private TrainingServiceImpl trainingService;

    @Test
    void listTasks_success_returnsPageResult() {
        TrainingTask task = new TrainingTask();
        task.setId(1L);
        task.setTaskName("test_training");
        task.setModelId(1L);
        task.setModelType("classification");
        task.setStatus("completed");
        task.setProgress(100);

        Page<TrainingTask> page = new Page<>(1, 20);
        page.setRecords(List.of(task));
        page.setTotal(1);

        Mockito.when(trainingTaskMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);

        PageResult<TrainingDTO> result = trainingService.listTasks(1, 20);

        Assertions.assertEquals(1, result.getTotal());
        Assertions.assertEquals("test_training", result.getRecords().get(0).getTaskName());
    }

    @Test
    void getById_success_returnsTrainingDTO() {
        TrainingTask task = new TrainingTask();
        task.setId(1L);
        task.setTaskName("test_training");
        task.setModelId(1L);
        task.setModelType("classification");
        task.setStatus("running");
        task.setProgress(50);

        Mockito.when(trainingTaskMapper.selectById(1L)).thenReturn(task);

        TrainingDTO result = trainingService.getById(1L);

        Assertions.assertEquals(1L, result.getId());
        Assertions.assertEquals("test_training", result.getTaskName());
        Assertions.assertEquals("running", result.getStatus());
    }

    @Test
    void getById_notFound_throws404() {
        Mockito.when(trainingTaskMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> trainingService.getById(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void create_success_insertsTask() {
        TrainingDTO.CreateRequest request = new TrainingDTO.CreateRequest();
        request.setTaskName("new_training");
        request.setModelId(1L);
        request.setModelType("regression");
        request.setEpochs(10);
        request.setCreator("admin");

        Mockito.when(trainingTaskMapper.insert(Mockito.any(TrainingTask.class))).thenReturn(1);

        trainingService.create(request);

        Mockito.verify(trainingTaskMapper).insert(Mockito.any(TrainingTask.class));
    }

    @Test
    void pause_success_pausesRunningTask() {
        TrainingTask task = new TrainingTask();
        task.setId(1L);
        task.setTaskName("running_task");
        task.setStatus("running");

        Mockito.when(trainingTaskMapper.selectById(1L)).thenReturn(task);
        Mockito.when(trainingTaskMapper.updateById(Mockito.any(TrainingTask.class))).thenReturn(1);

        trainingService.pause(1L);

        Mockito.verify(trainingTaskMapper).updateById(Mockito.any(TrainingTask.class));
    }

    @Test
    void pause_notRunning_throwsBusinessException() {
        TrainingTask task = new TrainingTask();
        task.setId(1L);
        task.setStatus("completed");

        Mockito.when(trainingTaskMapper.selectById(1L)).thenReturn(task);

        Assertions.assertThrows(BusinessException.class, () -> trainingService.pause(1L));
    }

    @Test
    void resume_success_resumesPausedTask() {
        TrainingTask task = new TrainingTask();
        task.setId(1L);
        task.setTaskName("paused_task");
        task.setStatus("paused");

        Mockito.when(trainingTaskMapper.selectById(1L)).thenReturn(task);
        Mockito.when(trainingTaskMapper.updateById(Mockito.any(TrainingTask.class))).thenReturn(1);

        trainingService.resume(1L);

        Mockito.verify(trainingTaskMapper).updateById(Mockito.any(TrainingTask.class));
    }

    @Test
    void resume_notPaused_throwsBusinessException() {
        TrainingTask task = new TrainingTask();
        task.setId(1L);
        task.setStatus("running");

        Mockito.when(trainingTaskMapper.selectById(1L)).thenReturn(task);

        Assertions.assertThrows(BusinessException.class, () -> trainingService.resume(1L));
    }

    @Test
    void delete_runningTask_throws409() {
        TrainingTask task = new TrainingTask();
        task.setId(1L);
        task.setStatus("running");

        Mockito.when(trainingTaskMapper.selectById(1L)).thenReturn(task);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> trainingService.delete(1L));
        Assertions.assertEquals(409, exception.getCode());
    }

    @Test
    void delete_completedTask_success() {
        TrainingTask task = new TrainingTask();
        task.setId(1L);
        task.setStatus("completed");

        Mockito.when(trainingTaskMapper.selectById(1L)).thenReturn(task);
        Mockito.when(trainingTaskMapper.updateById(Mockito.any(TrainingTask.class))).thenReturn(1);

        trainingService.delete(1L);

        Mockito.verify(trainingTaskMapper).updateById(Mockito.any(TrainingTask.class));
    }
}
