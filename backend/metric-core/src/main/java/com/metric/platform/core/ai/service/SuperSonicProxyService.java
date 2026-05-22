package com.metric.platform.core.ai.service;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.Map;

public interface SuperSonicProxyService {

    String getToken();

    JsonNode callApi(String path, String requestBody);

    JsonNode callApi(String path, String requestBody, String method);

    boolean isEnabled();

    String getBaseUrl();

    Long getAgentId();

    JsonNode parseQuery(String queryText, Long chatId, Long agentId);

    JsonNode executeQuery(Long queryId, Long parseId, Long chatId, String queryText);

    JsonNode suggestQuery(String queryText, Long agentId);

    JsonNode createConversation(String name, Long agentId);

    JsonNode createDatabase(Map<String, Object> databaseConfig);

    JsonNode createDomain(Map<String, Object> domainConfig);

    JsonNode createModel(Map<String, Object> modelConfig);

    JsonNode createDataSet(Map<String, Object> dataSetConfig);

    JsonNode createMetric(Map<String, Object> metricConfig);

    JsonNode updateMetric(Long metricId, Map<String, Object> metricConfig);

    JsonNode deleteMetric(Long metricId);

    JsonNode createDimension(Map<String, Object> dimensionConfig);

    JsonNode updateDimension(Long dimensionId, Map<String, Object> dimensionConfig);

    JsonNode deleteDimension(Long dimensionId);

    JsonNode createAgent(Map<String, Object> agentConfig);

    JsonNode updateAgent(Long agentId, Map<String, Object> agentConfig);

    JsonNode registerUser(Map<String, Object> userConfig);

    JsonNode getUserList();

    JsonNode getTokenForUser(String username, String password);
}
