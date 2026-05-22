package com.metric.platform.core.semantic.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.util.AESUtil;
import com.metric.platform.core.ai.service.SuperSonicProxyService;
import com.metric.platform.core.config.service.ConfigService;
import com.metric.platform.core.semantic.service.SemanticSyncService;
import com.metric.platform.infra.persistence.entity.*;
import com.metric.platform.infra.persistence.mapper.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class SemanticSyncServiceImpl implements SemanticSyncService {

    private final SuperSonicProxyService superSonicProxy;
    private final MetricDefinitionMapper metricDefinitionMapper;
    private final MetricDimensionMapper metricDimensionMapper;
    private final MetricTagMapper metricTagMapper;
    private final DataSourceMapper dataSourceMapper;
    private final SemanticSyncLogMapper semanticSyncLogMapper;
    private final ConfigService configService;
    private final ObjectMapper objectMapper;
    private final AESUtil aesUtil;

    @Override
    public void syncAll() {
        if (!superSonicProxy.isEnabled()) {
            log.warn("SuperSonic未启用, 跳过全量同步");
            return;
        }
        try {
            initSuperSonic();
        } catch (Exception e) {
            log.error("initSuperSonic失败, 继续同步指标和维度", e);
        }

        List<MetricDefinition> metrics = metricDefinitionMapper.selectList(
                new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getDeleted, 0)
        );
        for (MetricDefinition metric : metrics) {
            try {
                syncMetric(metric.getId(), "create");
            } catch (Exception e) {
                log.error("同步指标失败, metricId={}", metric.getId(), e);
            }
        }

        List<MetricDimension> dimensions = metricDimensionMapper.selectList(
                new LambdaQueryWrapper<MetricDimension>().eq(MetricDimension::getDeleted, 0)
        );
        for (MetricDimension dimension : dimensions) {
            try {
                syncDimension(dimension.getId(), "create");
            } catch (Exception e) {
                log.error("同步维度失败, dimensionId={}", dimension.getId(), e);
            }
        }

        log.info("全量同步完成, 指标数={}, 维度数={}", metrics.size(), dimensions.size());
    }

    @Override
    public void syncAll(String type) {
        if (!superSonicProxy.isEnabled()) {
            log.warn("SuperSonic未启用, 跳过全量同步");
            return;
        }

        if ("all".equals(type) || type == null) {
            syncAll();
            return;
        }

        try {
            initSuperSonic();
        } catch (Exception e) {
            log.error("initSuperSonic失败, 继续同步: {}", e.getMessage());
        }

        switch (type.toLowerCase()) {
            case "metrics" -> {
                List<MetricDefinition> metrics = metricDefinitionMapper.selectList(
                        new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getDeleted, 0)
                );
                for (MetricDefinition metric : metrics) {
                    try {
                        syncMetric(metric.getId(), "create");
                    } catch (Exception e) {
                        log.error("同步指标失败, metricId={}", metric.getId(), e);
                    }
                }
                log.info("指标全量同步完成, 指标数={}", metrics.size());
            }
            case "dimensions" -> {
                List<MetricDimension> dimensions = metricDimensionMapper.selectList(
                        new LambdaQueryWrapper<MetricDimension>().eq(MetricDimension::getDeleted, 0)
                );
                for (MetricDimension dimension : dimensions) {
                    try {
                        syncDimension(dimension.getId(), "create");
                    } catch (Exception e) {
                        log.error("同步维度失败, dimensionId={}: {}", dimension.getId(), e.getMessage());
                    }
                }
                log.info("维度全量同步完成, 维度数={}", dimensions.size());
            }
            case "tags" -> {
                List<MetricTag> tags = metricTagMapper.selectList(
                        new LambdaQueryWrapper<MetricTag>().eq(MetricTag::getDeleted, 0)
                );
                for (MetricTag tag : tags) {
                    try {
                        logSync("TAG", "create", tag.getId(), Map.of("name", tag.getTagName() != null ? tag.getTagName() : ""), null);
                    } catch (Exception e) {
                        log.error("同步标签失败, tagId={}", tag.getId(), e);
                    }
                }
                log.info("标签全量同步完成, 标签数={}", tags.size());
            }
            default -> log.warn("不支持的同步类型: {}", type);
        }
    }

    @Override
    public void syncMetric(Long metricId, String operation) {
        if (!superSonicProxy.isEnabled()) {
            log.warn("SuperSonic未启用, 跳过指标同步");
            return;
        }
        SemanticSyncLog syncLog = new SemanticSyncLog();
        syncLog.setSyncType("METRIC");
        syncLog.setOperation(operation);
        syncLog.setLocalId(metricId);
        syncLog.setCreatedAt(LocalDateTime.now());

        try {
            MetricDefinition metric = metricDefinitionMapper.selectById(metricId);
            if (metric == null) {
                syncLog.setStatus("FAILED");
                syncLog.setErrorMsg("指标不存在, id=" + metricId);
                semanticSyncLogMapper.insert(syncLog);
                return;
            }

            Map<String, Object> metricConfig = buildMetricConfig(metric);
            String requestBody = objectMapper.writeValueAsString(metricConfig);
            syncLog.setRequestBody(requestBody);

            JsonNode result;
            switch (operation.toLowerCase()) {
                case "create":
                    result = superSonicProxy.createMetric(metricConfig);
                    break;
                case "update":
                    result = superSonicProxy.updateMetric(metricId, metricConfig);
                    break;
                case "delete":
                    result = superSonicProxy.deleteMetric(metricId);
                    break;
                default:
                    syncLog.setStatus("FAILED");
                    syncLog.setErrorMsg("不支持的操作类型: " + operation);
                    semanticSyncLogMapper.insert(syncLog);
                    return;
            }

            String responseBody = objectMapper.writeValueAsString(result);
            syncLog.setResponseBody(responseBody);

            if (result != null && result.has("code") && result.get("code").asInt() == 200) {
                syncLog.setStatus("SUCCESS");
                JsonNode dataNode = result.get("data");
                if (dataNode != null && dataNode.has("id")) {
                    syncLog.setSupersonicId(dataNode.get("id").asLong());
                }
            } else {
                syncLog.setStatus("FAILED");
                String msg = result != null && result.has("msg") ? result.get("msg").asText() : "未知错误";
                syncLog.setErrorMsg(msg);
            }
        } catch (Exception e) {
            log.error("同步指标异常, metricId={}, operation={}", metricId, operation, e);
            syncLog.setStatus("ERROR");
            syncLog.setErrorMsg(e.getMessage());
        }
        semanticSyncLogMapper.insert(syncLog);
    }

    @Override
    public void syncDimension(Long dimensionId, String operation) {
        if (!superSonicProxy.isEnabled()) {
            log.warn("SuperSonic未启用, 跳过维度同步");
            return;
        }
        SemanticSyncLog syncLog = new SemanticSyncLog();
        syncLog.setSyncType("DIMENSION");
        syncLog.setOperation(operation);
        syncLog.setLocalId(dimensionId);
        syncLog.setCreatedAt(LocalDateTime.now());

        try {
            MetricDimension dimension = metricDimensionMapper.selectById(dimensionId);
            if (dimension == null) {
                syncLog.setStatus("FAILED");
                syncLog.setErrorMsg("维度不存在, id=" + dimensionId);
                semanticSyncLogMapper.insert(syncLog);
                return;
            }

            Map<String, Object> dimensionConfig = buildDimensionConfig(dimension);
            String requestBody = objectMapper.writeValueAsString(dimensionConfig);
            syncLog.setRequestBody(requestBody);

            JsonNode result;
            switch (operation.toLowerCase()) {
                case "create":
                    result = superSonicProxy.createDimension(dimensionConfig);
                    break;
                case "update":
                    result = superSonicProxy.updateDimension(dimensionId, dimensionConfig);
                    break;
                case "delete":
                    result = superSonicProxy.deleteDimension(dimensionId);
                    break;
                default:
                    syncLog.setStatus("FAILED");
                    syncLog.setErrorMsg("不支持的操作类型: " + operation);
                    semanticSyncLogMapper.insert(syncLog);
                    return;
            }

            String responseBody = objectMapper.writeValueAsString(result);
            syncLog.setResponseBody(responseBody);

            if (result != null && result.has("code") && result.get("code").asInt() == 200) {
                syncLog.setStatus("SUCCESS");
                JsonNode dataNode = result.get("data");
                if (dataNode != null && dataNode.has("id")) {
                    syncLog.setSupersonicId(dataNode.get("id").asLong());
                }
            } else {
                syncLog.setStatus("FAILED");
                String msg = result != null && result.has("msg") ? result.get("msg").asText() : "未知错误";
                syncLog.setErrorMsg(msg);
            }
        } catch (Exception e) {
            log.error("同步维度异常, dimensionId={}, operation={}", dimensionId, operation, e);
            syncLog.setStatus("ERROR");
            syncLog.setErrorMsg(e.getMessage());
        }
        semanticSyncLogMapper.insert(syncLog);
    }

    @Override
    public void syncDataSource(Long dataSourceId, String operation) {
        if (!superSonicProxy.isEnabled()) {
            log.warn("SuperSonic未启用, 跳过数据源同步");
            return;
        }
        SemanticSyncLog syncLog = new SemanticSyncLog();
        syncLog.setSyncType("DATASOURCE");
        syncLog.setOperation(operation);
        syncLog.setLocalId(dataSourceId);
        syncLog.setCreatedAt(LocalDateTime.now());

        try {
            DataSource dataSource = dataSourceMapper.selectById(dataSourceId);
            if (dataSource == null) {
                syncLog.setStatus("FAILED");
                syncLog.setErrorMsg("数据源不存在, id=" + dataSourceId);
                semanticSyncLogMapper.insert(syncLog);
                return;
            }

            Map<String, Object> databaseConfig = buildDatabaseConfig(dataSource);
            String requestBody = objectMapper.writeValueAsString(databaseConfig);
            syncLog.setRequestBody(requestBody);

            JsonNode result = superSonicProxy.createDatabase(databaseConfig);
            String responseBody = objectMapper.writeValueAsString(result);
            syncLog.setResponseBody(responseBody);

            if (result != null && result.has("code") && result.get("code").asInt() == 200) {
                syncLog.setStatus("SUCCESS");
                JsonNode dataNode = result.get("data");
                if (dataNode != null && dataNode.has("id")) {
                    syncLog.setSupersonicId(dataNode.get("id").asLong());
                }
            } else {
                syncLog.setStatus("FAILED");
                String msg = result != null && result.has("msg") ? result.get("msg").asText() : "未知错误";
                syncLog.setErrorMsg(msg);
            }
        } catch (Exception e) {
            log.error("同步数据源异常, dataSourceId={}, operation={}", dataSourceId, operation, e);
            syncLog.setStatus("ERROR");
            syncLog.setErrorMsg(e.getMessage());
        }
        semanticSyncLogMapper.insert(syncLog);
    }

    @Override
    public Map<String, Object> getSyncStatus() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("enabled", superSonicProxy.isEnabled());
        status.put("baseUrl", superSonicProxy.getBaseUrl());
        status.put("agentId", superSonicProxy.getAgentId());

        Long metricCount = metricDefinitionMapper.selectCount(
                new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getDeleted, 0)
        );
        Long dimensionCount = metricDimensionMapper.selectCount(
                new LambdaQueryWrapper<MetricDimension>().eq(MetricDimension::getDeleted, 0)
        );
        Long tagCount = metricTagMapper.selectCount(
                new LambdaQueryWrapper<MetricTag>().eq(MetricTag::getDeleted, 0)
        );

        status.put("localMetricCount", metricCount);
        status.put("localDimensionCount", dimensionCount);
        status.put("localTagCount", tagCount);

        Long successCount = semanticSyncLogMapper.selectCount(
                new LambdaQueryWrapper<SemanticSyncLog>().eq(SemanticSyncLog::getStatus, "SUCCESS")
        );
        Long failedCount = semanticSyncLogMapper.selectCount(
                new LambdaQueryWrapper<SemanticSyncLog>().in(SemanticSyncLog::getStatus, Arrays.asList("FAILED", "ERROR"))
        );

        status.put("syncSuccessCount", successCount);
        status.put("syncFailedCount", failedCount);

        return status;
    }

    @Override
    public void initSuperSonic() {
        if (!superSonicProxy.isEnabled()) {
            log.warn("SuperSonic未启用, 跳过初始化");
            return;
        }

        createOrUpdateAgentInSuperSonic();

        log.info("SuperSonic初始化完成: Agent已配置");
    }

    @Override
    @Transactional
    public int pullMetricsFromSuperSonic() {
        if (!superSonicProxy.isEnabled()) return 0;

        int pulled = 0;
        try {
            JsonNode domainList = superSonicProxy.callApi(
                    "/api/semantic/domain/getDomainList", "{}", "POST");
            JsonNode domains = extractDataArray(domainList);

            if (domains != null) {
                for (JsonNode domain : domains) {
                    Long domainId = domain.path("id").asLong();
                    try {
                        JsonNode models = fetchModelsForDomain(domainId);
                        if (models != null) {
                            for (JsonNode model : models) {
                                pulled += pullMetricsFromModel(model, domain);
                            }
                        }
                    } catch (Exception e) {
                        log.warn("Pull metrics from domain {} failed: {}", domainId, e.getMessage());
                    }
                }
            }
        } catch (Exception e) {
            log.error("Pull metrics from SuperSonic failed", e);
        }
        return pulled;
    }

    private int pullMetricsFromModel(JsonNode model, JsonNode domain) {
        int pulled = 0;
        JsonNode metrics = model.path("metrics");
        if (!metrics.isArray()) {
            Long modelId = model.path("id").asLong();
            try {
                JsonNode metricListResp = superSonicProxy.callApi(
                        "/api/semantic/metric/getMetricList", "{\"modelId\":" + modelId + "}", "POST");
                JsonNode metricData = metricListResp.has("data") ? metricListResp.get("data") : metricListResp;
                if (metricData.isArray()) {
                    metrics = metricData;
                }
            } catch (Exception e) {
                log.warn("Get metric list for model {} failed: {}", modelId, e.getMessage());
            }
        }

        if (metrics.isArray()) {
            for (JsonNode ssMetric : metrics) {
                try {
                    String bizName = ssMetric.path("bizName").asText("");
                    String name = ssMetric.path("name").asText("");

                    MetricDefinition existing = findMetricByCode(bizName);
                    if (existing == null && StringUtils.hasText(bizName)) {
                        MetricDefinition newMetric = new MetricDefinition();
                        newMetric.setMetricCode(bizName);
                        newMetric.setMetricName(name);
                        newMetric.setDescription(ssMetric.path("description").asText(""));
                        newMetric.setMetricType(ssMetric.path("defaultAgg").asText("SUM"));
                        newMetric.setBusinessDomain(domain.path("name").asText(""));
                        newMetric.setStatus(1);
                        metricDefinitionMapper.insert(newMetric);
                        pulled++;
                    } else if (existing != null) {
                        existing.setMetricName(name);
                        existing.setDescription(ssMetric.path("description").asText(""));
                        metricDefinitionMapper.updateById(existing);
                    }
                } catch (Exception e) {
                    log.warn("Pull metric failed: {}", e.getMessage());
                }
            }
        }
        return pulled;
    }

    @Override
    @Transactional
    public int pullDimensionsFromSuperSonic() {
        if (!superSonicProxy.isEnabled()) return 0;

        int pulled = 0;
        try {
            JsonNode domainList = superSonicProxy.callApi(
                    "/api/semantic/domain/getDomainList", "{}", "POST");
            JsonNode domains = extractDataArray(domainList);

            if (domains != null) {
                for (JsonNode domain : domains) {
                    Long domainId = domain.path("id").asLong();
                    try {
                        JsonNode models = fetchModelsForDomain(domainId);
                        if (models != null) {
                            for (JsonNode model : models) {
                                pulled += pullDimensionsFromModel(model);
                            }
                        }
                    } catch (Exception e) {
                        log.warn("Pull dimensions from domain {} failed: {}", domainId, e.getMessage());
                    }
                }
            }
        } catch (Exception e) {
            log.error("Pull dimensions from SuperSonic failed: {}", e.getMessage());
        }
        return pulled;
    }

    private int pullDimensionsFromModel(JsonNode model) {
        int pulled = 0;
        JsonNode dimensions = model.path("dimensions");
        if (!dimensions.isArray()) {
            Long modelId = model.path("id").asLong();
            try {
                JsonNode dimListResp = superSonicProxy.callApi(
                        "/api/semantic/dimension/getDimensionList", "{\"modelId\":" + modelId + "}", "POST");
                JsonNode dimData = dimListResp.has("data") ? dimListResp.get("data") : dimListResp;
                if (dimData.isArray()) {
                    dimensions = dimData;
                }
            } catch (Exception e) {
                log.warn("Get dimension list for model {} failed: {}", modelId, e.getMessage());
            }
        }

        if (dimensions.isArray()) {
            for (JsonNode ssDim : dimensions) {
                try {
                    String bizName = ssDim.path("bizName").asText("");
                    String name = ssDim.path("name").asText("");

                    MetricDimension existing = findDimensionByCode(bizName);
                    if (existing == null && StringUtils.hasText(bizName)) {
                        MetricDimension newDim = new MetricDimension();
                        newDim.setDimensionCode(bizName);
                        newDim.setDimensionName(name);
                        newDim.setDescription(ssDim.path("description").asText(""));
                        metricDimensionMapper.insert(newDim);
                        pulled++;
                    } else if (existing != null) {
                        existing.setDimensionName(name);
                        existing.setDescription(ssDim.path("description").asText(""));
                        metricDimensionMapper.updateById(existing);
                    }
                } catch (Exception e) {
                    log.warn("Pull dimension failed: {}", e.getMessage());
                }
            }
        }
        return pulled;
    }

    @Override
    public int pullAllFromSuperSonic() {
        int total = pullMetricsFromSuperSonic();
        total += pullDimensionsFromSuperSonic();
        return total;
    }

    @Override
    public Map<String, Object> getSemanticDiff() {
        Map<String, Object> diff = new LinkedHashMap<>();

        List<MetricDefinition> localMetrics = metricDefinitionMapper.selectList(
                new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getDeleted, 0));
        List<MetricDimension> localDims = metricDimensionMapper.selectList(
                new LambdaQueryWrapper<MetricDimension>().eq(MetricDimension::getDeleted, 0));

        diff.put("localMetrics", localMetrics.size());
        diff.put("localDimensions", localDims.size());

        Set<String> ssMetricCodes = new HashSet<>();
        Set<String> ssDimCodes = new HashSet<>();

        if (superSonicProxy.isEnabled()) {
            try {
                JsonNode domainList = superSonicProxy.callApi(
                        "/api/semantic/domain/getDomainList", "{}", "POST");
                JsonNode domains = extractDataArray(domainList);

                if (domains != null) {
                    for (JsonNode domain : domains) {
                        Long domainId = domain.path("id").asLong();
                        try {
                            JsonNode models = fetchModelsForDomain(domainId);
                            if (models != null) {
                                for (JsonNode model : models) {
                                    JsonNode metrics = model.path("metrics");
                                    if (metrics.isArray()) {
                                        for (JsonNode m : metrics) {
                                            ssMetricCodes.add(m.path("bizName").asText(""));
                                        }
                                    }
                                    JsonNode dimensions = model.path("dimensions");
                                    if (dimensions.isArray()) {
                                        for (JsonNode d : dimensions) {
                                            ssDimCodes.add(d.path("bizName").asText(""));
                                        }
                                    }
                                }
                            }
                        } catch (Exception e) {
                            log.warn("Get diff for domain {} failed: {}", domainId, e.getMessage());
                        }
                    }
                }
            } catch (Exception e) {
                log.warn("Get semantic diff failed: {}", e.getMessage());
            }
        }

        diff.put("superSonicMetrics", ssMetricCodes.size());
        diff.put("superSonicDimensions", ssDimCodes.size());

        List<String> localOnlyMetrics = localMetrics.stream()
                .map(MetricDefinition::getMetricCode)
                .filter(code -> !ssMetricCodes.contains(code))
                .toList();
        List<String> ssOnlyMetrics = ssMetricCodes.stream()
                .filter(code -> localMetrics.stream().noneMatch(m -> code.equals(m.getMetricCode())))
                .toList();

        diff.put("localOnlyMetrics", localOnlyMetrics);
        diff.put("superSonicOnlyMetrics", ssOnlyMetrics);

        return diff;
    }

    private JsonNode extractDataArray(JsonNode response) {
        if (response == null) return null;
        JsonNode data = response.has("data") ? response.get("data") : response;
        if (data.isArray()) return data;
        if (data.isObject() && data.has("list")) {
            JsonNode list = data.get("list");
            if (list.isArray()) return list;
        }
        return null;
    }

    private JsonNode fetchModelsForDomain(Long domainId) {
        try {
            JsonNode modelListResp = superSonicProxy.callApi(
                    "/api/semantic/model/getModelList", "{\"domainId\":" + domainId + "}", "POST");
            JsonNode models = extractDataArray(modelListResp);
            if (models != null) return models;
        } catch (Exception e) {
            log.debug("POST getModelList failed for domain {}: {}", domainId, e.getMessage());
        }

        try {
            JsonNode domainDetailResp = superSonicProxy.callApi(
                    "/api/semantic/domain/getDomainDetail", "{\"id\":" + domainId + "}", "POST");
            JsonNode detailData = domainDetailResp.has("data") ? domainDetailResp.get("data") : domainDetailResp;
            JsonNode modelList = detailData.path("modelList");
            if (modelList.isArray()) return modelList;
        } catch (Exception e) {
            log.debug("POST getDomainDetail failed for domain {}: {}", domainId, e.getMessage());
        }

        return null;
    }

    private MetricDefinition findMetricByCode(String metricCode) {
        return metricDefinitionMapper.selectOne(
                new LambdaQueryWrapper<MetricDefinition>()
                        .eq(MetricDefinition::getMetricCode, metricCode)
                        .eq(MetricDefinition::getDeleted, 0)
                        .last("LIMIT 1"));
    }

    private MetricDimension findDimensionByCode(String dimCode) {
        return metricDimensionMapper.selectOne(
                new LambdaQueryWrapper<MetricDimension>()
                        .eq(MetricDimension::getDimensionCode, dimCode)
                        .eq(MetricDimension::getDeleted, 0)
                        .last("LIMIT 1"));
    }

    private void createOrUpdateAgentInSuperSonic() {
        Map<String, Object> agentConfig = new LinkedHashMap<>();
        agentConfig.put("name", "指标中台助手");
        agentConfig.put("description", "指标中台智能问数助手，支持查询生产产量、销售收入、能耗、合格率等业务指标");
        agentConfig.put("status", 1);
        agentConfig.put("examples", List.of(
                "近5天生产产量汇总",
                "各区域销售收入对比",
                "能耗总量趋势",
                "合格率变化情况",
                "库存周转率是多少"
        ));

        Long currentAgentId = superSonicProxy.getAgentId();
        if (currentAgentId != null && currentAgentId > 1) {
            JsonNode result = superSonicProxy.updateAgent(currentAgentId, agentConfig);
            logSync("AGENT", "update", currentAgentId, agentConfig, result);
        } else {
            JsonNode result = superSonicProxy.createAgent(agentConfig);
            Long newAgentId = extractIdFromResult(result);
            logSync("AGENT", "create", null, agentConfig, result);
            if (newAgentId != null) {
                configService.update("supersonic_agent_id",
                        new com.metric.platform.core.config.dto.ConfigDTO.UpdateRequest() {{ setConfigValue(String.valueOf(newAgentId)); }});
                log.info("SuperSonic Agent创建成功, agentId={}, 已更新配置", newAgentId);
            }
        }
    }

    private Map<String, Object> buildMetricConfig(MetricDefinition metric) {
        Map<String, Object> config = new LinkedHashMap<>();
        config.put("name", metric.getMetricName());
        config.put("bizName", metric.getMetricCode());
        config.put("description", metric.getDescription());
        config.put("dataType", "NUMBER");

        String defaultAgg = "SUM";
        if (StringUtils.hasText(metric.getMetricType())) {
            switch (metric.getMetricType().toUpperCase()) {
                case "COUNT":
                    defaultAgg = "COUNT";
                    break;
                case "AVG":
                    defaultAgg = "AVG";
                    break;
                case "MAX":
                    defaultAgg = "MAX";
                    break;
                case "MIN":
                    defaultAgg = "MIN";
                    break;
                default:
                    defaultAgg = "SUM";
            }
        }
        config.put("defaultAgg", defaultAgg);

        List<String> tags = new ArrayList<>();
        if (StringUtils.hasText(metric.getBusinessDomain())) {
            tags.add(metric.getBusinessDomain());
        }
        config.put("tags", tags);

        return config;
    }

    private Map<String, Object> buildDimensionConfig(MetricDimension dimension) {
        Map<String, Object> config = new LinkedHashMap<>();
        config.put("name", dimension.getDimensionName());
        config.put("bizName", dimension.getDimensionCode());
        config.put("description", dimension.getDescription());
        config.put("type", "categorical");
        config.put("dimValueMaps", new ArrayList<>());

        return config;
    }

    private Map<String, Object> buildDatabaseConfig(DataSource dataSource) {
        Map<String, Object> config = new LinkedHashMap<>();
        config.put("name", dataSource.getSourceName());
        String url = String.format("jdbc:%s://%s:%d/%s?useUnicode=true&characterEncoding=UTF-8&useSSL=false",
                dataSource.getSourceType() != null ? dataSource.getSourceType().toLowerCase() : "mysql",
                dataSource.getHost(),
                dataSource.getPort() != null ? dataSource.getPort() : 3306,
                dataSource.getDatabaseName());
        config.put("url", url);
        config.put("dbType", StringUtils.hasText(dataSource.getSourceType()) ? dataSource.getSourceType().toUpperCase() : "MYSQL");
        config.put("username", dataSource.getUsername());
        String password = dataSource.getPassword();
        if (aesUtil.isEncrypted(password)) {
            password = aesUtil.decrypt(password);
        }
        config.put("password", password);

        return config;
    }

    private void logSync(String syncType, String operation, Long localId, Map<String, Object> requestBody, JsonNode result) {
        SemanticSyncLog syncLog = new SemanticSyncLog();
        syncLog.setSyncType(syncType);
        syncLog.setOperation(operation);
        syncLog.setLocalId(localId);
        syncLog.setCreatedAt(LocalDateTime.now());

        try {
            syncLog.setRequestBody(objectMapper.writeValueAsString(requestBody));
        } catch (Exception e) {
            log.warn("序列化请求体失败", e);
            syncLog.setRequestBody("序列化失败");
        }

        try {
            syncLog.setResponseBody(result != null ? objectMapper.writeValueAsString(result) : null);
        } catch (Exception e) {
            log.warn("序列化响应体失败", e);
            syncLog.setResponseBody("序列化失败");
        }

        if (result != null && result.has("code") && result.get("code").asInt() == 200) {
            syncLog.setStatus("SUCCESS");
            JsonNode dataNode = result.get("data");
            if (dataNode != null && dataNode.has("id")) {
                syncLog.setSupersonicId(dataNode.get("id").asLong());
            }
        } else {
            syncLog.setStatus("FAILED");
            String msg = result != null && result.has("msg") ? result.get("msg").asText() : "未知错误";
            syncLog.setErrorMsg(msg);
        }

        semanticSyncLogMapper.insert(syncLog);
    }

    private Long extractIdFromResult(JsonNode result) {
        if (result != null && result.has("data")) {
            JsonNode dataNode = result.get("data");
            if (dataNode.has("id")) {
                return dataNode.get("id").asLong();
            }
        }
        return null;
    }

    @Override
    public void syncFromSuperSonic(String metricCode) {
        if (!superSonicProxy.isEnabled()) {
            log.warn("SuperSonic未启用, 跳过从SuperSonic同步");
            return;
        }

        try {
            MetricDefinition metric = findMetricByCode(metricCode);
            if (metric != null) {
                syncMetric(metric.getId(), "update");
            } else {
                log.warn("本地未找到指标: {}", metricCode);
            }
        } catch (Exception e) {
            log.error("从SuperSonic同步指标失败", e);
        }
    }

    @Override
    public void syncBidirectional(Long metricId) {
        if (!superSonicProxy.isEnabled()) {
            log.warn("SuperSonic未启用, 跳过双向同步");
            return;
        }

        MetricDefinition metric = metricDefinitionMapper.selectById(metricId);
        if (metric == null) {
            log.warn("指标不存在: {}", metricId);
            return;
        }

        syncMetric(metricId, "update");
        log.info("双向同步完成: metricId={}", metricId);
    }

    @Override
    @Transactional
    public void fullBidirectionalSync() {
        if (!superSonicProxy.isEnabled()) {
            log.warn("SuperSonic未启用, 跳过全量双向同步");
            return;
        }

        log.info("开始全量双向同步...");

        List<MetricDefinition> metrics = metricDefinitionMapper.selectList(
                new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getDeleted, 0));
        for (MetricDefinition metric : metrics) {
            try {
                syncMetric(metric.getId(), "update");
            } catch (Exception e) {
                log.warn("同步指标失败: metricId={}, error={}", metric.getId(), e.getMessage());
            }
        }

        List<MetricDimension> dimensions = metricDimensionMapper.selectList(
                new LambdaQueryWrapper<MetricDimension>().eq(MetricDimension::getDeleted, 0));
        for (MetricDimension dimension : dimensions) {
            try {
                syncDimension(dimension.getId(), "update");
            } catch (Exception e) {
                log.warn("同步维度失败: dimensionId={}, error={}", dimension.getId(), e.getMessage());
            }
        }

        log.info("全量双向同步完成: metrics={}, dimensions={}", metrics.size(), dimensions.size());
    }
}
