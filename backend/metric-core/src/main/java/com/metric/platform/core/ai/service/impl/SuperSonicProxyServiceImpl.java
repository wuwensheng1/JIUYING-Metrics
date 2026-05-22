package com.metric.platform.core.ai.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.metric.platform.core.ai.service.SuperSonicProxyService;
import com.metric.platform.core.config.service.ConfigService;
import com.metric.platform.common.exception.BusinessException;
import io.github.resilience4j.bulkhead.annotation.Bulkhead;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class SuperSonicProxyServiceImpl implements SuperSonicProxyService {

    private final ConfigService configService;
    private final ObjectMapper objectMapper;

    @Value("${supersonic.api.url:http://localhost:9080}")
    private String defaultBaseUrl;

    @Value("${supersonic.default-agent-id:1}")
    private Long defaultAgentId;

    @Value("${supersonic.auth.username:admin}")
    private String defaultAuthUsername;

    @Value("${supersonic.auth.password:admin}")
    private String defaultAuthPassword;

    private static final String BASE_URL_KEY = "supersonic_base_url";
    private static final String USERNAME_KEY = "supersonic_username";
    private static final String PASSWORD_KEY = "supersonic_password";
    private static final String AGENT_ID_KEY = "supersonic_agent_id";

    private String cachedToken;
    private Instant tokenExpiry;
    private static final Duration TOKEN_TTL = Duration.ofMinutes(25);

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Override
    public boolean isEnabled() {
        return StringUtils.hasText(configService.getValue(BASE_URL_KEY));
    }

    @Override
    public String getBaseUrl() {
        String baseUrl = configService.getValue(BASE_URL_KEY);
        return StringUtils.hasText(baseUrl) ? baseUrl : defaultBaseUrl;
    }

    @Override
    public Long getAgentId() {
        String agentIdStr = configService.getValue(AGENT_ID_KEY);
        if (StringUtils.hasText(agentIdStr)) {
            try {
                return Long.parseLong(agentIdStr);
            } catch (NumberFormatException ignored) {
            }
        }
        return defaultAgentId;
    }

    @Override
    public synchronized String getToken() {
        if (cachedToken != null && tokenExpiry != null && Instant.now().isBefore(tokenExpiry)) {
            return cachedToken;
        }

        String username = configService.getValue(USERNAME_KEY);
        String password = configService.getValue(PASSWORD_KEY);
        if (!StringUtils.hasText(username)) username = defaultAuthUsername;
        if (!StringUtils.hasText(password)) password = defaultAuthPassword;

        try {
            ObjectNode loginBody = objectMapper.createObjectNode();
            loginBody.put("name", username);
            loginBody.put("password", password);

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(getBaseUrl() + "/api/auth/user/login"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(loginBody.toString()))
                    .timeout(Duration.ofSeconds(10))
                    .build();

            HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            JsonNode respJson = objectMapper.readTree(response.body());

            if (respJson.has("data") && respJson.get("data").isTextual()) {
                cachedToken = respJson.get("data").asText();
                tokenExpiry = Instant.now().plus(TOKEN_TTL);
                log.info("SuperSonic token获取成功, 过期时间: {}", tokenExpiry);
                return cachedToken;
            }
            if (respJson.has("data") && respJson.get("data").has("token")) {
                cachedToken = respJson.get("data").get("token").asText();
                tokenExpiry = Instant.now().plus(TOKEN_TTL);
                return cachedToken;
            }
            log.warn("SuperSonic token获取失败, 响应: {}", response.body());
        } catch (Exception e) {
            log.error("获取SuperSonic Token失败", e);
        }
        throw new RuntimeException("获取SuperSonic Token失败，请检查服务配置和连接状态");
    }

    @Override
    public JsonNode callApi(String path, String requestBody) {
        return callApi(path, requestBody, "POST");
    }

    @Override
    @CircuitBreaker(name = "supersonic", fallbackMethod = "supersonicFallback")
    @Retry(name = "supersonic")
    @Bulkhead(name = "supersonic")
    public JsonNode callApi(String path, String requestBody, String method) {
        try {
            String url = getBaseUrl() + path;
            String token = getToken();

            HttpRequest.Builder builder = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + token)
                    .timeout(Duration.ofSeconds(60));

            if ("GET".equalsIgnoreCase(method)) {
                builder.GET();
            } else if ("DELETE".equalsIgnoreCase(method)) {
                builder.DELETE();
            } else if ("PUT".equalsIgnoreCase(method)) {
                builder.PUT(HttpRequest.BodyPublishers.ofString(requestBody != null ? requestBody : "{}"));
            } else {
                builder.POST(HttpRequest.BodyPublishers.ofString(requestBody != null ? requestBody : "{}"));
            }

            HttpResponse<String> response = httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() == 401 || response.statusCode() == 403) {
                log.info("Token可能过期, 清除缓存并重试");
                cachedToken = null;
                tokenExpiry = null;
                token = getToken();
                builder.header("Authorization", "Bearer " + token);
                response = httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());
            }

            if (response.statusCode() >= 400) {
                log.warn("SuperSonic API调用失败: {} {}, status: {}, body: {}",
                        method, path, response.statusCode(),
                        response.body().length() > 300 ? response.body().substring(0, 300) : response.body());
            }

            return objectMapper.readTree(response.body());
        } catch (Exception e) {
            log.error("SuperSonic API调用异常: {} {}", method, path, e);
            return objectMapper.createObjectNode().put("code", -1).put("msg", "操作失败");
        }
    }

    @Override
    public JsonNode parseQuery(String queryText, Long chatId, Long agentId) {
        ObjectNode reqBody = objectMapper.createObjectNode();
        reqBody.put("queryText", queryText);
        if (chatId != null) {
            reqBody.put("chatId", chatId);
        }
        reqBody.put("agentId", agentId != null ? agentId : getAgentId());

        ObjectNode userNode = reqBody.putObject("user");
        String username = configService.getValue(USERNAME_KEY);
        userNode.put("id", String.valueOf(getCurrentUserId()));
        userNode.put("name", StringUtils.hasText(username) ? username : "admin");

        return callApi("/api/chat/query/parse", reqBody.toString());
    }

    @Override
    public JsonNode executeQuery(Long queryId, Long parseId, Long chatId, String queryText) {
        ObjectNode reqBody = objectMapper.createObjectNode();
        if (queryId != null) reqBody.put("queryId", queryId);
        if (parseId != null) reqBody.put("parseId", parseId);
        if (chatId != null) reqBody.put("chatId", chatId);
        reqBody.put("agentId", getAgentId());
        if (StringUtils.hasText(queryText)) reqBody.put("queryText", queryText);

        ObjectNode userNode = reqBody.putObject("user");
        String username = configService.getValue(USERNAME_KEY);
        userNode.put("id", String.valueOf(getCurrentUserId()));
        userNode.put("name", StringUtils.hasText(username) ? username : "admin");

        return callApi("/api/chat/query/execute", reqBody.toString());
    }

    @Override
    public JsonNode suggestQuery(String queryText, Long agentId) {
        ObjectNode reqBody = objectMapper.createObjectNode();
        reqBody.put("queryText", queryText);
        reqBody.put("agentId", agentId != null ? agentId : getAgentId());

        ObjectNode userNode = reqBody.putObject("user");
        String username = configService.getValue(USERNAME_KEY);
        userNode.put("id", String.valueOf(getCurrentUserId()));
        userNode.put("name", StringUtils.hasText(username) ? username : "admin");

        return callApi("/api/chat/query/suggest", reqBody.toString());
    }

    @Override
    public JsonNode createConversation(String name, Long agentId) {
        ObjectNode reqBody = objectMapper.createObjectNode();
        if (StringUtils.hasText(name)) reqBody.put("chatName", name);
        if (agentId != null) reqBody.put("agentId", agentId);

        ObjectNode userNode = reqBody.putObject("user");
        userNode.put("id", String.valueOf(getCurrentUserId()));
        userNode.put("name", "admin");

        return callApi("/api/chat/conversation", reqBody.toString());
    }

    @Override
    public JsonNode createDatabase(Map<String, Object> databaseConfig) {
        try {
            return callApi("/api/semantic/database/createOrUpdateDatabase", objectMapper.writeValueAsString(databaseConfig));
        } catch (Exception e) {
            log.error("创建SuperSonic数据库失败", e);
            return objectMapper.createObjectNode().put("code", -1).put("msg", "操作失败");
        }
    }

    @Override
    public JsonNode createDomain(Map<String, Object> domainConfig) {
        try {
            return callApi("/api/semantic/domain/createDomain", objectMapper.writeValueAsString(domainConfig));
        } catch (Exception e) {
            log.error("创建SuperSonic域失败", e);
            return objectMapper.createObjectNode().put("code", -1).put("msg", "操作失败");
        }
    }

    @Override
    public JsonNode createModel(Map<String, Object> modelConfig) {
        try {
            return callApi("/api/semantic/model/createModel", objectMapper.writeValueAsString(modelConfig));
        } catch (Exception e) {
            log.error("创建SuperSonic模型失败", e);
            return objectMapper.createObjectNode().put("code", -1).put("msg", "操作失败");
        }
    }

    @Override
    public JsonNode createDataSet(Map<String, Object> dataSetConfig) {
        try {
            return callApi("/api/semantic/dataSet", objectMapper.writeValueAsString(dataSetConfig));
        } catch (Exception e) {
            log.error("创建SuperSonic数据集失败", e);
            return objectMapper.createObjectNode().put("code", -1).put("msg", "操作失败");
        }
    }

    @Override
    public JsonNode createMetric(Map<String, Object> metricConfig) {
        try {
            return callApi("/api/semantic/metric/createMetric", objectMapper.writeValueAsString(metricConfig));
        } catch (Exception e) {
            log.error("创建SuperSonic指标失败", e);
            return objectMapper.createObjectNode().put("code", -1).put("msg", "操作失败");
        }
    }

    @Override
    public JsonNode updateMetric(Long metricId, Map<String, Object> metricConfig) {
        try {
            metricConfig.put("id", metricId);
            return callApi("/api/semantic/metric", objectMapper.writeValueAsString(metricConfig), "PUT");
        } catch (Exception e) {
            log.error("更新SuperSonic指标失败", e);
            return objectMapper.createObjectNode().put("code", -1).put("msg", "操作失败");
        }
    }

    @Override
    public JsonNode deleteMetric(Long metricId) {
        return callApi("/api/semantic/metric/" + metricId, null, "DELETE");
    }

    @Override
    public JsonNode createDimension(Map<String, Object> dimensionConfig) {
        try {
            return callApi("/api/semantic/dimension/createDimension", objectMapper.writeValueAsString(dimensionConfig));
        } catch (Exception e) {
            log.error("创建SuperSonic维度失败", e);
            return objectMapper.createObjectNode().put("code", -1).put("msg", "操作失败");
        }
    }

    @Override
    public JsonNode updateDimension(Long dimensionId, Map<String, Object> dimensionConfig) {
        try {
            dimensionConfig.put("id", dimensionId);
            return callApi("/api/semantic/dimension", objectMapper.writeValueAsString(dimensionConfig), "PUT");
        } catch (Exception e) {
            log.error("更新SuperSonic维度失败", e);
            return objectMapper.createObjectNode().put("code", -1).put("msg", "操作失败");
        }
    }

    @Override
    public JsonNode deleteDimension(Long dimensionId) {
        return callApi("/api/semantic/dimension/" + dimensionId, null, "DELETE");
    }

    @Override
    public JsonNode createAgent(Map<String, Object> agentConfig) {
        try {
            return callApi("/api/chat/agent", objectMapper.writeValueAsString(agentConfig));
        } catch (Exception e) {
            log.error("创建SuperSonic Agent失败", e);
            return objectMapper.createObjectNode().put("code", -1).put("msg", "操作失败");
        }
    }

    @Override
    public JsonNode updateAgent(Long agentId, Map<String, Object> agentConfig) {
        try {
            agentConfig.put("id", agentId);
            return callApi("/api/chat/agent", objectMapper.writeValueAsString(agentConfig), "PUT");
        } catch (Exception e) {
            log.error("更新SuperSonic Agent失败", e);
            return objectMapper.createObjectNode().put("code", -1).put("msg", "操作失败");
        }
    }

    @Override
    public JsonNode registerUser(Map<String, Object> userConfig) {
        try {
            return callApi("/api/auth/user/register", objectMapper.writeValueAsString(userConfig));
        } catch (Exception e) {
            log.error("注册SuperSonic用户失败", e);
            return objectMapper.createObjectNode().put("code", -1).put("msg", "操作失败");
        }
    }

    @Override
    public JsonNode getUserList() {
        return callApi("/api/auth/user/getUserList", null, "GET");
    }

    @Override
    public JsonNode getTokenForUser(String username, String password) {
        try {
            ObjectNode loginBody = objectMapper.createObjectNode();
            loginBody.put("name", username);
            loginBody.put("password", password);

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(getBaseUrl() + "/api/auth/user/login"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(loginBody.toString()))
                    .timeout(Duration.ofSeconds(10))
                    .build();

            HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            return objectMapper.readTree(response.body());
        } catch (Exception e) {
            log.error("获取SuperSonic用户Token失败", e);
            return objectMapper.createObjectNode().put("code", -1).put("msg", "操作失败");
        }
    }

    private JsonNode supersonicFallback(String path, String requestBody, String method, Throwable t) {
        log.error("SuperSonic circuit breaker fallback triggered for {} {}: {}", method, path, t.getMessage());
        return objectMapper.createObjectNode().put("code", -1).put("msg", "服务暂时不可用，请稍后重试");
    }

    private Long getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getDetails() instanceof Long userId) {
            return userId;
        }
        throw new BusinessException(401, "无法获取当前用户ID，请先登录");
    }
}
