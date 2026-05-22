package com.metric.platform.core.schedule.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.config.service.ConfigService;
import com.metric.platform.core.schedule.dto.DolphinSchedulerDTO;
import com.metric.platform.core.schedule.service.DolphinSchedulerService;
import com.metric.platform.infra.persistence.entity.ScheduleTask;
import com.metric.platform.infra.persistence.mapper.ScheduleTaskMapper;
import io.github.resilience4j.bulkhead.annotation.Bulkhead;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.locks.ReentrantLock;

@Slf4j
@Service
@RequiredArgsConstructor
public class DolphinSchedulerServiceImpl implements DolphinSchedulerService {

    private final ConfigService configService;
    private final ScheduleTaskMapper scheduleTaskMapper;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    @Value("${dolphinscheduler.callback.url:http://host.docker.internal:8080}")
    private String defaultCallbackUrl;

    @Value("${dolphinscheduler.callback.secret:metric-platform-callback-secret}")
    private String defaultCallbackSecret;

    @Value("${dolphinscheduler.auth.username:admin}")
    private String defaultAuthUsername;

    @Value("${dolphinscheduler.auth.password:dolphinscheduler123}")
    private String defaultAuthPassword;

    private volatile String cachedSessionId;
    private volatile long sessionTimestamp;
    private static final long SESSION_TTL_MS = 30 * 60 * 1000;
    private final ReentrantLock loginLock = new ReentrantLock();

    @Override
    @CircuitBreaker(name = "dolphinScheduler", fallbackMethod = "dolphinFallback")
    @Retry(name = "dolphinScheduler")
    @Bulkhead(name = "dolphinScheduler")
    public boolean isAvailable() {
        String apiUrl = configService.getValue("dolphinscheduler.api.url");
        if (!StringUtils.hasText(apiUrl)) {
            return false;
        }
        try {
            String sessionId = getOrCreateSession();
            HttpHeaders headers = new HttpHeaders();
            headers.set("sessionId", sessionId);
            HttpEntity<Void> entity = new HttpEntity<>(headers);
            ResponseEntity<String> response = restTemplate.exchange(
                    getApiUrl() + "/projects?pageNo=1&pageSize=1",
                    HttpMethod.GET, entity, String.class);
            return response.getStatusCode().is2xxSuccessful();
        } catch (Exception e) {
            log.warn("DolphinScheduler is not available: {}", e.getMessage());
            return false;
        }
    }

    @Override
    public List<DolphinSchedulerDTO.ProjectInfo> listProjects() {
        String apiUrl = getApiUrl();
        try {
            return callDsApi(
                    headers -> restTemplate.exchange(apiUrl + "/projects?pageNo=1&pageSize=100", HttpMethod.GET, new HttpEntity<>(headers), String.class),
                    response -> parseProjectList(response.getBody()));
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to list DS projects", e);
            throw new BusinessException("获取DolphinScheduler项目列表失败: " + e.getMessage(), e);
        }
    }

    @Override
    @Transactional
    public Long createProject(String name, String description) {
        String apiUrl = getApiUrl();
        HttpHeaders headers = buildSessionHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
        formData.add("projectName", name);
        formData.add("description", description != null ? description : "");

        HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(formData, headers);
        ResponseEntity<String> response = restTemplate.exchange(
                apiUrl + "/projects",
                HttpMethod.POST, entity, String.class);

        String parseError = null;
        try {
            JsonNode root = objectMapper.readTree(response.getBody());
            JsonNode data = root.get("data");
            if (data != null && data.has("code")) {
                return data.get("code").asLong();
            }
        } catch (Exception e) {
            log.error("Failed to parse create project response", e);
            parseError = e.getMessage();
        }
        throw new BusinessException("创建DolphinScheduler项目失败" + (parseError != null ? ": " + parseError : ""));
    }

    @Override
    public List<DolphinSchedulerDTO.ProcessDefinition> listProcessDefinitions(Long projectCode) {
        String apiUrl = getApiUrl();
        try {
            return callDsApi(
                    headers -> restTemplate.exchange(apiUrl + "/projects/" + projectCode + "/process-definition/list?pageNo=1&pageSize=100", HttpMethod.GET, new HttpEntity<>(headers), String.class),
                    response -> parseProcessDefinitionList(response.getBody()));
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to list DS process definitions for projectCode={}", projectCode, e);
            throw new BusinessException("获取DolphinScheduler工作流列表失败: " + e.getMessage(), e);
        }
    }

    @Override
    @Transactional
    public Long createProcessDefinition(DolphinSchedulerDTO.CreateProcessRequest request) {
        String apiUrl = getApiUrl();

        MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
        formData.add("name", request.getName());
        formData.add("description", request.getDescription() != null ? request.getDescription() : "");
        formData.add("locations", "[]");
        formData.add("taskDefinitionJson", buildTaskDefinitionJson(request.getTasks()));
        formData.add("taskRelationJson", buildTaskRelationJson(request.getRelations()));

        try {
            return callDsApi(
                    headers -> {
                        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
                        HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(formData, headers);
                        return restTemplate.exchange(apiUrl + "/projects/" + request.getProjectCode() + "/process-definition",
                                HttpMethod.POST, entity, String.class);
                    },
                    response -> {
                        String parseError = null;
                        try {
                            JsonNode root = objectMapper.readTree(response.getBody());
                            JsonNode data = root.get("data");
                            if (data != null && data.has("code")) {
                                return data.get("code").asLong();
                            }
                        } catch (Exception e) {
                            log.error("Failed to parse create process definition response", e);
                            parseError = e.getMessage();
                        }
                        throw new BusinessException("创建DolphinScheduler工作流失败" + (parseError != null ? ": " + parseError : ""));
                    });
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to create DS process definition", e);
            throw new BusinessException("创建DolphinScheduler工作流失败: " + e.getMessage(), e);
        }
    }

    @Override
    @Transactional
    public Long scheduleProcessDefinition(Long processDefinitionCode, String crontab) {
        String apiUrl = getApiUrl();
        HttpHeaders headers = buildSessionHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        Long projectCode = getFirstProjectCode();

        String safeCrontab = crontab.replaceAll("[\"\\\\]", "");
        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        String startTime = now.format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd 00:00:00"));
        String endTime = now.plusYears(5).format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd 00:00:00"));

        ObjectNode scheduleObj = objectMapper.createObjectNode();
        scheduleObj.put("startTime", startTime);
        scheduleObj.put("endTime", endTime);
        scheduleObj.put("crontab", safeCrontab);
        String scheduleJson = scheduleObj.toString();

        MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
        formData.add("processDefinitionCode", String.valueOf(processDefinitionCode));
        formData.add("schedule", scheduleJson);
        formData.add("warningType", "NONE");
        formData.add("warningGroupId", "0");
        formData.add("failureStrategy", "END");
        formData.add("workerGroup", "default");
        formData.add("processInstancePriority", "MEDIUM");

        HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(formData, headers);
        ResponseEntity<String> response = restTemplate.exchange(
                apiUrl + "/projects/" + projectCode + "/schedules",
                HttpMethod.POST, entity, String.class);

        try {
            JsonNode root = objectMapper.readTree(response.getBody());
            int code = root.get("code").asInt();
            if (code != 0) {
                String msg = root.has("msg") ? root.get("msg").asText() : "";
                log.error("调度DolphinScheduler工作流失败, response: {}", response.getBody());
                throw new BusinessException("调度DolphinScheduler工作流失败: " + msg);
            }
            JsonNode data = root.get("data");
            if (data != null && data.has("id")) {
                long scheduleId = data.get("id").asLong();
                releaseSchedule(projectCode, scheduleId);
                return scheduleId;
            }
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to parse schedule response", e);
            throw new BusinessException("调度DolphinScheduler工作流失败: " + e.getMessage(), e);
        }
        throw new BusinessException("调度DolphinScheduler工作流失败: 响应数据无效");
    }

    @Override
    public void triggerProcess(Long processDefinitionCode) {
        String apiUrl = getApiUrl();
        Long projectCode = getFirstProjectCode();

        MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
        formData.add("processDefinitionCode", String.valueOf(processDefinitionCode));
        formData.add("failureStrategy", "END");
        formData.add("warningType", "NONE");
        formData.add("warningGroupId", "0");
        formData.add("taskDependType", "TASK_POST");
        formData.add("execType", "COMPLEMENT_DATA");
        formData.add("runMode", "RUN_MODE_SERIAL");
        formData.add("processInstancePriority", "MEDIUM");
        formData.add("workerGroup", "default");

        try {
            callDsApi(
                    headers -> {
                        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
                        HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(formData, headers);
                        return restTemplate.exchange(
                                apiUrl + "/projects/" + projectCode + "/executors/start-process-instance",
                                HttpMethod.POST, entity, String.class);
                    },
                    response -> null);
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to trigger DS process {}", processDefinitionCode, e);
            throw new BusinessException("触发DolphinScheduler工作流失败: " + e.getMessage(), e);
        }
    }

    @Override
    public DolphinSchedulerDTO.ProcessInstance getProcessInstance(Long instanceId) {
        String apiUrl = getApiUrl();
        Long projectCode = getFirstProjectCode();

        try {
            return callDsApi(
                    headers -> restTemplate.exchange(
                            apiUrl + "/projects/" + projectCode + "/process-instances/" + instanceId,
                            HttpMethod.GET, new HttpEntity<>(headers), String.class),
                    response -> {
                        String parseError = null;
                        try {
                            JsonNode root = objectMapper.readTree(response.getBody());
                            JsonNode data = root.get("data");
                            if (data != null) {
                                return parseProcessInstance(data);
                            }
                        } catch (Exception e) {
                            log.error("Failed to parse process instance response", e);
                            parseError = e.getMessage();
                        }
                        throw new BusinessException("获取DolphinScheduler实例详情失败" + (parseError != null ? ": " + parseError : ""));
                    });
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to get DS process instance {}", instanceId, e);
            throw new BusinessException("获取DolphinScheduler实例详情失败: " + e.getMessage(), e);
        }
    }

    @Override
    public List<DolphinSchedulerDTO.TaskInstance> getTaskInstances(Long processInstanceId) {
        String apiUrl = getApiUrl();
        Long projectCode = getFirstProjectCode();

        try {
            return callDsApi(
                    headers -> restTemplate.exchange(
                            apiUrl + "/projects/" + projectCode + "/task-instances?processInstanceId=" + processInstanceId,
                            HttpMethod.GET, new HttpEntity<>(headers), String.class),
                    response -> parseTaskInstanceList(response.getBody()));
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to get DS task instances for processInstanceId={}", processInstanceId, e);
            throw new BusinessException("获取DolphinScheduler任务实例失败: " + e.getMessage(), e);
        }
    }

    @Override
    @Transactional
    public void syncTaskToDolphinScheduler(Long scheduleTaskId) {
        ScheduleTask task = scheduleTaskMapper.selectById(scheduleTaskId);
        if (task == null) {
            throw new BusinessException(404, "调度任务不存在");
        }

        Long projectCode = getFirstProjectCode();

        deleteProcessDefinitionByName(projectCode, task.getTaskName());

        Long taskCode = generateTaskCodes(projectCode, 1);
        if (taskCode == null) {
            throw new BusinessException("获取DolphinScheduler任务编码失败");
        }

        String taskType = mapTaskType(task.getTaskType());
        String taskParamsJson;
        if ("SHELL".equals(taskType)) {
            String callbackHost = configService.getValue("metric.platform.callback.host");
            if (!StringUtils.hasText(callbackHost)) {
                callbackHost = defaultCallbackUrl;
            }
            String callbackSecret = configService.getValue("metric.platform.callback.secret");
            if (!StringUtils.hasText(callbackSecret)) {
                callbackSecret = defaultCallbackSecret;
            }
            String callbackScript = String.format(
                    "curl -s -X POST '%s/api/v1/pipeline/%d/callback' " +
                    "-H 'Content-Type: application/json' " +
                    "-H 'X-Callback-Secret: %s'",
                    callbackHost, task.getId(), callbackSecret);
            ObjectNode shellParams = objectMapper.createObjectNode();
            shellParams.putArray("resourceList");
            shellParams.putArray("localParams");
            shellParams.put("rawScript", callbackScript);
            taskParamsJson = shellParams.toString();
        } else {
            ObjectNode sqlParams = objectMapper.createObjectNode();
            sqlParams.put("type", "MYSQL");
            sqlParams.put("datasource", 1);
            sqlParams.put("sql", "SELECT 1");
            sqlParams.putArray("localParams");
            sqlParams.put("udfs", "");
            sqlParams.putArray("preStatements");
            sqlParams.putArray("postStatements");
            taskParamsJson = sqlParams.toString();
        }

        ArrayNode taskDefArray = objectMapper.createArrayNode();
        ObjectNode taskDefNode = objectMapper.createObjectNode();
        taskDefNode.put("code", taskCode);
        taskDefNode.put("name", task.getTaskName());
        taskDefNode.put("taskType", taskType);
        taskDefNode.put("taskParams", taskParamsJson);
        taskDefNode.put("flag", "YES");
        taskDefNode.put("isCache", "NO");
        taskDefNode.put("taskTimeout", 0);
        taskDefNode.put("timeoutFlag", "CLOSE");
        taskDefNode.put("delayTime", 0);
        taskDefNode.put("environmentCode", -1);
        taskDefNode.put("failRetryTimes", 0);
        taskDefNode.put("failRetryInterval", 1);
        taskDefNode.put("workerGroup", "default");
        taskDefNode.put("taskPriority", "MEDIUM");
        taskDefNode.put("version", 0);
        taskDefNode.put("taskGroupId", 0);
        taskDefNode.put("taskGroupPriority", 0);
        taskDefNode.put("cpuQuota", -1);
        taskDefNode.put("memoryMax", -1);
        taskDefNode.put("taskExecuteType", "BATCH");
        taskDefArray.add(taskDefNode);

        ArrayNode taskRelArray = objectMapper.createArrayNode();
        ObjectNode taskRelNode = objectMapper.createObjectNode();
        taskRelNode.put("name", "");
        taskRelNode.put("preTaskCode", 0);
        taskRelNode.put("preTaskVersion", 0);
        taskRelNode.put("postTaskCode", taskCode);
        taskRelNode.put("postTaskVersion", 0);
        taskRelNode.put("conditionType", "NONE");
        taskRelNode.put("conditionParams", "{}");
        taskRelArray.add(taskRelNode);

        String taskDefJson = taskDefArray.toString();
        String taskRelJson = taskRelArray.toString();

        HttpHeaders headers = buildSessionHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
        formData.add("name", task.getTaskName());
        formData.add("description", "同步自指标中台: " + task.getTaskName());
        formData.add("locations", "[]");
        formData.add("taskDefinitionJson", taskDefJson);
        formData.add("taskRelationJson", taskRelJson);
        formData.add("globalParams", "[]");
        formData.add("timeout", "0");
        formData.add("executionType", "PARALLEL");

        HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(formData, headers);
        ResponseEntity<String> response = restTemplate.exchange(
                getApiUrl() + "/projects/" + projectCode + "/process-definition",
                HttpMethod.POST, entity, String.class);

        try {
            JsonNode root = objectMapper.readTree(response.getBody());
            int code = root.get("code").asInt();
            if (code != 0) {
                String msg = root.has("msg") ? root.get("msg").asText() : "";
                log.error("DS工作流创建失败, response: {}", response.getBody());
                throw new BusinessException("DS工作流创建失败: " + msg);
            }
            JsonNode data = root.get("data");
            Long processCode = null;
            if (data != null && data.has("code")) {
                processCode = data.get("code").asLong();
            }

            if (processCode != null) {
                releaseProcessDefinition(projectCode, processCode);
                task.setDsProcessCode(processCode);
                if (task.getCronExpression() != null && !task.getCronExpression().isEmpty()) {
                    Long scheduleId = scheduleProcessDefinition(processCode, task.getCronExpression());
                    task.setDsScheduleId(scheduleId);
                }
                scheduleTaskMapper.updateById(task);
            }

            log.info("Synced schedule task {} to DolphinScheduler, processCode={}", scheduleTaskId, processCode);
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("DS sync failed for scheduleTaskId={}", scheduleTaskId, e);
            throw new BusinessException("DS同步失败: " + e.getMessage(), e);
        }
    }

    private void releaseProcessDefinition(Long projectCode, Long processDefinitionCode) {
        String apiUrl = getApiUrl();
        HttpHeaders headers = buildSessionHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
        formData.add("releaseState", "ONLINE");

        HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(formData, headers);
        try {
            ResponseEntity<String> response = restTemplate.exchange(
                    apiUrl + "/projects/" + projectCode + "/process-definition/" + processDefinitionCode + "/release",
                    HttpMethod.POST, entity, String.class);
            JsonNode root = objectMapper.readTree(response.getBody());
            int code = root.get("code").asInt();
            if (code != 0) {
                log.warn("Failed to release process definition {}: {}", processDefinitionCode, response.getBody());
            } else {
                log.info("Released process definition {} to ONLINE", processDefinitionCode);
            }
        } catch (Exception e) {
            log.warn("Failed to release process definition {}", processDefinitionCode, e);
        }
    }

    private void releaseSchedule(Long projectCode, long scheduleId) {
        String apiUrl = getApiUrl();
        HttpHeaders headers = buildSessionHeaders();

        HttpEntity<Void> entity = new HttpEntity<>(headers);
        try {
            ResponseEntity<String> response = restTemplate.exchange(
                    apiUrl + "/projects/" + projectCode + "/schedules/" + scheduleId + "/online",
                    HttpMethod.POST, entity, String.class);
            JsonNode root = objectMapper.readTree(response.getBody());
            int code = root.get("code").asInt();
            if (code != 0) {
                log.warn("Failed to release schedule {}: {}", scheduleId, response.getBody());
            } else {
                log.info("Released schedule {} to ONLINE", scheduleId);
            }
        } catch (Exception e) {
            log.warn("Failed to release schedule {}", scheduleId, e);
        }
    }

    @Override
    public void deleteProcessDefinition(Long projectCode, Long processDefinitionCode) {
        try {
            String apiUrl = getApiUrl();

            try {
                HttpHeaders queryHeaders = buildSessionHeaders();
                HttpEntity<Void> queryEntity = new HttpEntity<>(queryHeaders);
                ResponseEntity<String> scheduleResp = restTemplate.exchange(
                        apiUrl + "/projects/" + projectCode + "/schedules?processDefinitionCode=" + processDefinitionCode,
                        HttpMethod.GET, queryEntity, String.class);
                JsonNode scheduleRoot = objectMapper.readTree(scheduleResp.getBody());
                JsonNode scheduleData = scheduleRoot.get("data");
                if (scheduleData != null && scheduleData.has("id")) {
                    long scheduleId = scheduleData.get("id").asLong();
                    try {
                        HttpHeaders offlineSchedHeaders = buildSessionHeaders();
                        HttpEntity<Void> offlineSchedEntity = new HttpEntity<>(offlineSchedHeaders);
                        restTemplate.exchange(
                                apiUrl + "/projects/" + projectCode + "/schedules/" + scheduleId + "/offline",
                                HttpMethod.POST, offlineSchedEntity, String.class);
                        log.info("Offlined schedule {} for process definition {}", scheduleId, processDefinitionCode);
                    } catch (Exception e) {
                        log.debug("Failed to offline schedule {}: {}", scheduleId, e.getMessage());
                    }
                }
            } catch (Exception e) {
                log.debug("No schedule found for process definition {}", processDefinitionCode);
            }

            HttpHeaders headers = buildSessionHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

            MultiValueMap<String, String> offlineData = new LinkedMultiValueMap<>();
            offlineData.add("releaseState", "OFFLINE");
            HttpEntity<MultiValueMap<String, String>> offlineEntity = new HttpEntity<>(offlineData, headers);
            restTemplate.exchange(
                    apiUrl + "/projects/" + projectCode + "/process-definition/" + processDefinitionCode + "/release",
                    HttpMethod.POST, offlineEntity, String.class);

            HttpHeaders delHeaders = buildSessionHeaders();
            HttpEntity<Void> delEntity = new HttpEntity<>(delHeaders);
            restTemplate.exchange(
                    apiUrl + "/projects/" + projectCode + "/process-definition/" + processDefinitionCode,
                    HttpMethod.DELETE, delEntity, String.class);

            log.info("Deleted process definition {}", processDefinitionCode);
        } catch (Exception e) {
            log.warn("Failed to delete process definition {}: {}", processDefinitionCode, e.getMessage());
        }
    }

    @Override
    public void offlineSchedule(Long projectCode, Long scheduleId) {
        try {
            String apiUrl = getApiUrl();
            HttpHeaders headers = buildSessionHeaders();
            HttpEntity<Void> entity = new HttpEntity<>(headers);
            restTemplate.exchange(
                    apiUrl + "/projects/" + projectCode + "/schedules/" + scheduleId + "/offline",
                    HttpMethod.POST, entity, String.class);
            log.info("Offlined DS schedule {}", scheduleId);
        } catch (Exception e) {
            log.warn("Failed to offline DS schedule {}: {}", scheduleId, e.getMessage());
        }
    }

    @Override
    public void onlineSchedule(Long projectCode, Long scheduleId) {
        releaseSchedule(projectCode, scheduleId);
    }

    private void deleteProcessDefinitionByName(Long projectCode, String name) {
        try {
            List<DolphinSchedulerDTO.ProcessDefinition> definitions = listProcessDefinitions(projectCode);
            for (DolphinSchedulerDTO.ProcessDefinition def : definitions) {
                if (name.equals(def.getName())) {
                    deleteProcessDefinition(projectCode, def.getCode());
                    log.info("Deleted existing process definition: {} ({})", def.getName(), def.getCode());
                    break;
                }
            }
        } catch (Exception e) {
            log.warn("Failed to delete process definition by name: {}", e.getMessage());
        }
    }

    private Long generateTaskCodes(Long projectCode, int count) {
        String apiUrl = getApiUrl();
        HttpHeaders headers = buildSessionHeaders();
        HttpEntity<Void> entity = new HttpEntity<>(headers);

        try {
            ResponseEntity<String> response = restTemplate.exchange(
                    apiUrl + "/projects/" + projectCode + "/task-definition/gen-task-codes?genNum=" + count,
                    HttpMethod.GET, entity, String.class);

            JsonNode root = objectMapper.readTree(response.getBody());
            JsonNode data = root.get("data");
            if (data != null && data.isArray() && !data.isEmpty()) {
                return data.get(0).asLong();
            }
        } catch (Exception e) {
            log.error("Failed to generate task codes", e);
        }
        return null;
    }

    private String getApiUrl() {
        String apiUrl = configService.getValue("dolphinscheduler.api.url");
        if (!StringUtils.hasText(apiUrl)) {
            throw new BusinessException("DolphinScheduler API地址未配置，请在系统配置中设置 dolphinscheduler.api.url");
        }
        String url = apiUrl.endsWith("/") ? apiUrl.substring(0, apiUrl.length() - 1) : apiUrl;
        if (url.endsWith("/dolphinscheduler")) {
            return url;
        }
        return url + "/dolphinscheduler";
    }

    private Long getFirstProjectCode() {
        List<DolphinSchedulerDTO.ProjectInfo> projects = listProjects();
        if (projects.isEmpty()) {
            return createProject("metric-platform", "指标中台自动创建");
        }
        return projects.get(0).getCode();
    }

    private String getOrCreateSession() {
        if (cachedSessionId != null && System.currentTimeMillis() - sessionTimestamp < SESSION_TTL_MS) {
            return cachedSessionId;
        }
        loginLock.lock();
        try {
            if (cachedSessionId != null && System.currentTimeMillis() - sessionTimestamp < SESSION_TTL_MS) {
                return cachedSessionId;
            }
            String apiUrl = getApiUrl();
            String username = configService.getValue("dolphinscheduler.api.username");
            String password = configService.getValue("dolphinscheduler.api.password");
            if (!StringUtils.hasText(username)) username = defaultAuthUsername;
            if (!StringUtils.hasText(password)) password = defaultAuthPassword;

            HttpHeaders loginHeaders = new HttpHeaders();
            loginHeaders.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            MultiValueMap<String, String> loginBody = new LinkedMultiValueMap<>();
            loginBody.add("userName", username);
            loginBody.add("userPassword", password);

            HttpEntity<MultiValueMap<String, String>> loginEntity = new HttpEntity<>(loginBody, loginHeaders);
            ResponseEntity<String> loginResp = restTemplate.exchange(
                    apiUrl + "/login", HttpMethod.POST, loginEntity, String.class);

            JsonNode root = objectMapper.readTree(loginResp.getBody());
            if (root.has("data") && root.get("data").has("sessionId")) {
                String sessionId = root.get("data").get("sessionId").asText();
                cachedSessionId = sessionId;
                sessionTimestamp = System.currentTimeMillis();
                log.info("DolphinScheduler login success, sessionId={}", sessionId.substring(0, 8) + "...");
                return sessionId;
            }
            throw new BusinessException("DolphinScheduler登录失败");
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("DS login failed", e);
            throw new BusinessException("DolphinScheduler登录失败: " + e.getMessage(), e);
        } finally {
            loginLock.unlock();
        }
    }

    private HttpHeaders buildSessionHeaders() {
        String sessionId = getOrCreateSession();
        HttpHeaders headers = new HttpHeaders();
        headers.set("sessionId", sessionId);
        headers.setContentType(MediaType.APPLICATION_JSON);
        return headers;
    }

    private void invalidateSession() {
        cachedSessionId = null;
        sessionTimestamp = 0;
    }

    private boolean isSessionExpired(ResponseEntity<String> response) {
        if (response.getStatusCode().value() == 401) return true;
        try {
            JsonNode root = objectMapper.readTree(response.getBody());
            int code = root.has("code") ? root.get("code").asInt() : 0;
            return code == 10001 || code == 50001;
        } catch (Exception e) {
            log.error("DolphinScheduler operation failed", e);
            return false;
        }
    }

    private boolean dolphinFallback(Throwable t) {
        log.error("DolphinScheduler circuit breaker fallback triggered: {}", t.getMessage());
        return false;
    }

    @FunctionalInterface
    private interface DsApiCall {
        ResponseEntity<String> execute(HttpHeaders headers);
    }

    private <T> T callDsApi(DsApiCall apiCall, java.util.function.Function<ResponseEntity<String>, T> parser) {
        HttpHeaders headers = buildSessionHeaders();
        ResponseEntity<String> response = apiCall.execute(headers);
        if (isSessionExpired(response)) {
            log.info("DS session expired, re-login and retry");
            invalidateSession();
            headers = buildSessionHeaders();
            response = apiCall.execute(headers);
        }
        return parser.apply(response);
    }

    private String buildTaskDefinitionJson(List<DolphinSchedulerDTO.TaskNode> tasks) {
        ArrayNode taskDefs = objectMapper.createArrayNode();
        if (tasks != null) {
            for (DolphinSchedulerDTO.TaskNode task : tasks) {
                ObjectNode taskNode = objectMapper.createObjectNode();
                taskNode.put("code", Long.parseLong(task.getCode()));
                taskNode.put("name", task.getName());
                taskNode.put("taskType", task.getTaskType());
                taskNode.put("taskParams", task.getTaskParams() != null ? task.getTaskParams() : "{}");
                taskNode.put("description", task.getDescription() != null ? task.getDescription() : "");
                taskNode.put("delayTime", task.getDelayTime());
                taskNode.put("environmentCode", task.getEnvironmentCode() != null ? task.getEnvironmentCode() : "-1");
                taskNode.put("failRetryTimes", task.getFailRetryTimes() != null ? task.getFailRetryTimes() : "0");
                taskNode.put("failRetryInterval", task.getFailRetryInterval() != null ? task.getFailRetryInterval() : "1");
                taskNode.put("flag", task.getFlag() == 1 ? "YES" : "NO");
                taskNode.put("isCache", "NO");
                taskNode.put("taskTimeout", 0);
                taskNode.put("timeoutFlag", "CLOSE");
                taskNode.put("workerGroup", "default");
                taskNode.put("taskPriority", "MEDIUM");
                taskNode.put("version", 0);
                taskNode.put("taskGroupId", 0);
                taskNode.put("taskGroupPriority", 0);
                taskNode.put("cpuQuota", -1);
                taskNode.put("memoryMax", -1);
                taskNode.put("taskExecuteType", "BATCH");
                taskDefs.add(taskNode);
            }
        }
        return taskDefs.toString();
    }

    private String buildTaskRelationJson(List<DolphinSchedulerDTO.TaskRelation> relations) {
        ArrayNode taskRelations = objectMapper.createArrayNode();
        if (relations != null) {
            for (DolphinSchedulerDTO.TaskRelation relation : relations) {
                ObjectNode rel = objectMapper.createObjectNode();
                rel.put("name", "");
                try {
                    rel.put("preTaskCode", Long.parseLong(relation.getPreTaskCode()));
                } catch (NumberFormatException e) {
                    rel.put("preTaskCode", 0L);
                }
                rel.put("preTaskVersion", 0);
                try {
                    rel.put("postTaskCode", Long.parseLong(relation.getPostTaskCode()));
                } catch (NumberFormatException e) {
                    rel.put("postTaskCode", 0L);
                }
                rel.put("postTaskVersion", 0);
                rel.put("conditionType", "NONE");
                rel.put("conditionParams", "{}");
                taskRelations.add(rel);
            }
        }
        return taskRelations.toString();
    }

    private String mapTaskType(String localTaskType) {
        return switch (localTaskType) {
            case "quality_check", "alert_check", "metric_sync" -> "SQL";
            case "report_generate", "data_pipeline" -> "SHELL";
            default -> "SHELL";
        };
    }

    private List<DolphinSchedulerDTO.ProjectInfo> parseProjectList(String responseBody) {
        List<DolphinSchedulerDTO.ProjectInfo> result = new ArrayList<>();
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode data = root.get("data");
            if (data != null && data.isArray()) {
                for (JsonNode node : data) {
                    DolphinSchedulerDTO.ProjectInfo info = new DolphinSchedulerDTO.ProjectInfo();
                    if (node.has("code")) info.setCode(node.get("code").asLong());
                    if (node.has("id")) info.setId(node.get("id").asLong());
                    if (node.has("name")) info.setName(node.get("name").asText());
                    if (node.has("description")) info.setDescription(node.get("description").asText());
                    if (node.has("createTime")) info.setCreateTime(parseDateTime(node.get("createTime")));
                    result.add(info);
                }
            } else if (data != null && data.has("totalList") && data.get("totalList").isArray()) {
                for (JsonNode node : data.get("totalList")) {
                    DolphinSchedulerDTO.ProjectInfo info = new DolphinSchedulerDTO.ProjectInfo();
                    if (node.has("code")) info.setCode(node.get("code").asLong());
                    if (node.has("id")) info.setId(node.get("id").asLong());
                    if (node.has("name")) info.setName(node.get("name").asText());
                    if (node.has("description")) info.setDescription(node.get("description").asText());
                    if (node.has("createTime")) info.setCreateTime(parseDateTime(node.get("createTime")));
                    result.add(info);
                }
            }
        } catch (Exception e) {
            log.error("Failed to parse project list", e);
        }
        return result;
    }

    private List<DolphinSchedulerDTO.ProcessDefinition> parseProcessDefinitionList(String responseBody) {
        List<DolphinSchedulerDTO.ProcessDefinition> result = new ArrayList<>();
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode data = root.get("data");
            JsonNode list = null;
            if (data != null && data.has("totalList")) {
                list = data.get("totalList");
            } else if (data != null && data.isArray()) {
                list = data;
            }
            if (list != null && list.isArray()) {
                for (JsonNode node : list) {
                    JsonNode pd = node.has("processDefinition") ? node.get("processDefinition") : node;
                    DolphinSchedulerDTO.ProcessDefinition def = new DolphinSchedulerDTO.ProcessDefinition();
                    if (pd.has("code")) def.setCode(pd.get("code").asLong());
                    if (pd.has("name")) def.setName(pd.get("name").asText());
                    if (pd.has("projectCode")) def.setProjectCode(pd.get("projectCode").asLong());
                    if (pd.has("description")) def.setDescription(pd.get("description").asText());
                    if (pd.has("version")) def.setVersion(pd.get("version").asInt());
                    if (pd.has("locations")) def.setLocations(pd.get("locations").asText());
                    if (pd.has("taskDefinitionJson")) def.setTaskDefinitionJson(pd.get("taskDefinitionJson").asText());
                    if (pd.has("createTime")) def.setCreateTime(parseDateTime(pd.get("createTime")));
                    if (pd.has("updateTime")) def.setUpdateTime(parseDateTime(pd.get("updateTime")));
                    result.add(def);
                }
            }
        } catch (Exception e) {
            log.error("Failed to parse process definition list", e);
        }
        return result;
    }

    private DolphinSchedulerDTO.ProcessInstance parseProcessInstance(JsonNode node) {
        DolphinSchedulerDTO.ProcessInstance instance = new DolphinSchedulerDTO.ProcessInstance();
        if (node.has("id")) instance.setId(node.get("id").asLong());
        if (node.has("name")) instance.setName(node.get("name").asText());
        if (node.has("processDefinitionCode"))
            instance.setProcessDefinitionCode(node.get("processDefinitionCode").asLong());
        if (node.has("state")) instance.setState(node.get("state").asText());
        if (node.has("startTime")) instance.setStartTime(parseDateTime(node.get("startTime")));
        if (node.has("endTime")) instance.setEndTime(parseDateTime(node.get("endTime")));
        if (node.has("runTimes")) instance.setRunTimes(node.get("runTimes").asText());
        if (node.has("host")) instance.setHost(node.get("host").asText());
        return instance;
    }

    private List<DolphinSchedulerDTO.TaskInstance> parseTaskInstanceList(String responseBody) {
        List<DolphinSchedulerDTO.TaskInstance> result = new ArrayList<>();
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode data = root.get("data");
            JsonNode list = null;
            if (data != null && data.has("totalList")) {
                list = data.get("totalList");
            } else if (data != null && data.isArray()) {
                list = data;
            }
            if (list != null && list.isArray()) {
                for (JsonNode node : list) {
                    DolphinSchedulerDTO.TaskInstance inst = new DolphinSchedulerDTO.TaskInstance();
                    if (node.has("id")) inst.setId(node.get("id").asLong());
                    if (node.has("name")) inst.setName(node.get("name").asText());
                    if (node.has("taskType")) inst.setTaskType(node.get("taskType").asText());
                    if (node.has("state")) inst.setState(node.get("state").asText());
                    if (node.has("startTime")) inst.setStartTime(parseDateTime(node.get("startTime")));
                    if (node.has("endTime")) inst.setEndTime(parseDateTime(node.get("endTime")));
                    if (node.has("host")) inst.setHost(node.get("host").asText());
                    if (node.has("log")) inst.setLog(node.get("log").asText());
                    result.add(inst);
                }
            }
        } catch (Exception e) {
            log.error("Failed to parse task instance list", e);
        }
        return result;
    }

    private LocalDateTime parseDateTime(JsonNode node) {
        if (node == null || node.isNull()) return null;
        if (node.isNumber()) {
            long ts = node.asLong();
            if (ts > 1_000_000_000_000L) {
                return LocalDateTime.ofInstant(java.time.Instant.ofEpochMilli(ts), java.time.ZoneId.systemDefault());
            }
            return LocalDateTime.ofInstant(java.time.Instant.ofEpochSecond(ts), java.time.ZoneId.systemDefault());
        }
        String text = node.asText();
        if (text == null || text.isEmpty()) return null;
        try {
            return LocalDateTime.parse(text, java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
        } catch (Exception e) {
            try {
                return LocalDateTime.parse(text);
            } catch (Exception ex) {
                return null;
            }
        }
    }
}
