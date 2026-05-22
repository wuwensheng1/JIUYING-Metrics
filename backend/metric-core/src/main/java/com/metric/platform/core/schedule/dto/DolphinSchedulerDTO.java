package com.metric.platform.core.schedule.dto;

import lombok.Data;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class DolphinSchedulerDTO {

    @Data
    public static class ProjectInfo {
        private Long code;
        private Long id;
        private String name;
        private String description;
        private LocalDateTime createTime;
    }

    @Data
    public static class ProcessDefinition {
        private Long code;
        private String name;
        private Long projectCode;
        private String description;
        private String locations;
        private String taskDefinitionJson;
        private int version;
        private LocalDateTime createTime;
        private LocalDateTime updateTime;
    }

    @Data
    public static class CreateProcessRequest {
        private String name;
        private Long projectCode;
        private String description;
        private List<TaskNode> tasks;
        private List<TaskRelation> relations;
    }

    @Data
    public static class TaskNode {
        private String code;
        @NotBlank(message = "任务名称不能为空")
        private String name;
        @NotBlank(message = "任务类型不能为空")
        private String taskType;
        private String taskParams;
        private String description;
        private int delayTime;
        private String environmentCode;
        private String failRetryTimes;
        private String failRetryInterval;
        private int flag;
    }

    @Data
    public static class TaskRelation {
        private String preTaskCode;
        private String postTaskCode;
    }

    @Data
    public static class ProcessInstance {
        private Long id;
        private String name;
        private Long processDefinitionCode;
        private String state;
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private String runTimes;
        private String host;
    }

    @Data
    public static class TaskInstance {
        private Long id;
        private String name;
        private String taskType;
        private String state;
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private String host;
        private String log;
    }
}
