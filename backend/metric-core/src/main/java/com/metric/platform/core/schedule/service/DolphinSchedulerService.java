package com.metric.platform.core.schedule.service;

import com.metric.platform.core.schedule.dto.DolphinSchedulerDTO;
import java.util.List;
import java.util.Map;

public interface DolphinSchedulerService {
    boolean isAvailable();
    List<DolphinSchedulerDTO.ProjectInfo> listProjects();
    Long createProject(String name, String description);
    List<DolphinSchedulerDTO.ProcessDefinition> listProcessDefinitions(Long projectCode);
    Long createProcessDefinition(DolphinSchedulerDTO.CreateProcessRequest request);
    Long scheduleProcessDefinition(Long processDefinitionCode, String crontab);
    void triggerProcess(Long processDefinitionCode);
    DolphinSchedulerDTO.ProcessInstance getProcessInstance(Long instanceId);
    List<DolphinSchedulerDTO.TaskInstance> getTaskInstances(Long processInstanceId);
    void syncTaskToDolphinScheduler(Long scheduleTaskId);
    void deleteProcessDefinition(Long projectCode, Long processDefinitionCode);
    void offlineSchedule(Long projectCode, Long scheduleId);
    void onlineSchedule(Long projectCode, Long scheduleId);
}
