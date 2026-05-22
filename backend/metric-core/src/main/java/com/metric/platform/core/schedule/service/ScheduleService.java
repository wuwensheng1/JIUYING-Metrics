package com.metric.platform.core.schedule.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.schedule.dto.ScheduleDTO;

import java.util.List;
import java.util.Map;

public interface ScheduleService {
    PageResult<ScheduleDTO.ScheduleTaskDTO> listTasks(int page, int size);
    ScheduleDTO.ScheduleTaskDTO getById(Long id);
    void create(ScheduleDTO.CreateRequest request);
    void update(Long id, ScheduleDTO.UpdateRequest request);
    void delete(Long id);
    void start(Long id);
    void stop(Long id);
    PageResult<ScheduleDTO.ScheduleLogDTO> listLogs(Long taskId, int page, int size);
    ScheduleDTO.CronValidationResult validateCronExpression(String cronExpression);
    List<ScheduleDTO.ScheduleTaskDTO> getDependencyTasks(Long taskId);
    void executeWithDependencies(Long taskId);
    Map<String, Object> getTaskStatistics();
}
