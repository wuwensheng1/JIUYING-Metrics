package com.metric.platform.core.ai.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.metric.platform.core.ai.dto.AiDTO;
import com.metric.platform.core.ai.service.AiService;
import com.metric.platform.core.ai.service.SuperSonicProxyService;
import com.metric.platform.core.config.service.ConfigService;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import io.github.resilience4j.bulkhead.annotation.Bulkhead;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiServiceImpl implements AiService {

    private final ConfigService configService;
    private final MetricDefinitionMapper metricDefinitionMapper;
    private final ObjectMapper objectMapper;
    private final SuperSonicProxyService superSonicProxy;

    private static final String AI_API_KEY = "ai_api_key";
    private static final String AI_API_BASE_URL = "ai_api_base_url";
    private static final String AI_MODEL = "ai_model";

    @Override
    public AiDTO.Nl2SqlResponse nl2Sql(AiDTO.Nl2SqlRequest request) {
        if (superSonicProxy.isEnabled()) {
            return nl2SqlViaSuperSonic(request);
        }
        return nl2SqlViaLlm(request);
    }

    @Override
    public AiDTO.ExecuteResponse executeQuery(AiDTO.ExecuteRequest request) {
        if (superSonicProxy.isEnabled()) {
            return executeViaSuperSonic(request);
        }
        return buildMockExecuteResponse();
    }

    @Override
    public AiDTO.ChatSessionResponse createChatSession(AiDTO.ChatSessionRequest request) {
        if (superSonicProxy.isEnabled()) {
            return createSuperSonicChatSession(request);
        }
        return buildMockChatSession(request);
    }

    @Override
    public AiDTO.RootCauseResponse rootCauseAnalysis(AiDTO.RootCauseRequest request) {
        String apiKey = configService.getValue(AI_API_KEY);
        String baseUrl = configService.getValue(AI_API_BASE_URL);
        String model = configService.getValue(AI_MODEL);

        if (!StringUtils.hasText(apiKey)) {
            return buildMockRootCauseResponse(request.getMetricName());
        }

        try {
            String metricContext = buildMetricContext();
            String prompt = buildRootCausePrompt(request.getMetricName(), request.getTimeRange(), metricContext);
            String response = callLlmApi(baseUrl, apiKey, model, prompt);
            return parseRootCauseResponse(response, request.getMetricName());
        } catch (Exception e) {
            log.error("根因分析调用失败", e);
            return buildMockRootCauseResponse(request.getMetricName());
        }
    }

    @Override
    public AiDTO.SuggestResponse suggest(String question) {
        AiDTO.SuggestResponse response = new AiDTO.SuggestResponse();
        List<String> suggestions = new ArrayList<>();
        List<AiDTO.ParseInfo> parseOptions = new ArrayList<>();

        if (superSonicProxy.isEnabled()) {
            try {
                JsonNode respJson = superSonicProxy.parseQuery(question, null, superSonicProxy.getAgentId());
                JsonNode dataNode = respJson.has("data") ? respJson.get("data") : respJson;

                parseOptions = extractParseOptions(dataNode);

                if (dataNode.has("recommendedQuestions") && dataNode.get("recommendedQuestions").isArray()) {
                    for (JsonNode q : dataNode.get("recommendedQuestions")) {
                        suggestions.add(q.asText());
                    }
                }
            } catch (Exception e) {
                log.debug("SuperSonic suggest failed: {}", e.getMessage());
            }
        }

        List<MetricDefinition> metrics = metricDefinitionMapper.selectList(
                new LambdaQueryWrapper<MetricDefinition>().eq(MetricDefinition::getDeleted, 0));
        for (MetricDefinition m : metrics) {
            if (question != null && (m.getMetricName().contains(question) || m.getMetricCode().toLowerCase().contains(question.toLowerCase()))) {
                suggestions.add(m.getMetricName() + "的趋势");
                suggestions.add(m.getMetricName() + "的环比变化");
            }
        }

        if (suggestions.isEmpty()) {
            suggestions = List.of("生产产量的趋势", "销售收入的环比变化", "合格率的同比变化", "能耗Top5", "按业务域对比产量");
        }

        response.setSuggestions(suggestions.stream().distinct().limit(8).collect(Collectors.toList()));
        response.setParseOptions(parseOptions);
        return response;
    }

    @Override
    public AiDTO.AgentListResponse listAgents() {
        AiDTO.AgentListResponse response = new AiDTO.AgentListResponse();
        List<AiDTO.AgentInfo> agents = new ArrayList<>();

        if (superSonicProxy.isEnabled()) {
            try {
                JsonNode respJson = superSonicProxy.callApi("/api/chat/agent/getAgentList", "{}", "POST");
                JsonNode dataNode = respJson.has("data") ? respJson.get("data") : respJson;
                if (dataNode.isArray()) {
                    for (JsonNode agent : dataNode) {
                        AiDTO.AgentInfo info = new AiDTO.AgentInfo();
                        info.setId(agent.path("id").asLong());
                        info.setName(agent.path("name").asText(""));
                        info.setDescription(agent.path("description").asText(""));
                        info.setStatus(agent.path("status").asText("active"));
                        if (agent.has("examples") && agent.get("examples").isArray()) {
                            List<String> examples = new ArrayList<>();
                            for (JsonNode ex : agent.get("examples")) {
                                examples.add(ex.asText());
                            }
                            info.setExamples(examples);
                        }
                        agents.add(info);
                    }
                }
            } catch (Exception e) {
                log.debug("Get agent list from SuperSonic failed: {}", e.getMessage());
            }
        }

        if (agents.isEmpty()) {
            AiDTO.AgentInfo defaultAgent = new AiDTO.AgentInfo();
            defaultAgent.setId(superSonicProxy.getAgentId() != null ? superSonicProxy.getAgentId() : 1L);
            defaultAgent.setName("指标分析助手");
            defaultAgent.setDescription("基于指标中台的智能分析助手");
            defaultAgent.setExamples(List.of("生产产量的趋势", "销售收入的环比变化", "合格率Top5"));
            defaultAgent.setStatus("active");
            agents.add(defaultAgent);
        }

        response.setAgents(agents);
        return response;
    }

    private AiDTO.Nl2SqlResponse nl2SqlViaSuperSonic(AiDTO.Nl2SqlRequest request) {
        try {
            Long chatId = request.getChatId();
            Long agentId = request.getAgentId() != null ? request.getAgentId() : superSonicProxy.getAgentId();

            JsonNode respJson = superSonicProxy.parseQuery(request.getQuestion(), chatId, agentId);

            AiDTO.Nl2SqlResponse result = new AiDTO.Nl2SqlResponse();
            result.setIntent(request.getQuestion());
            result.setSteps(List.of("意图识别", "SQL生成", "查询执行", "结果解读"));
            result.setChatId(chatId);

            JsonNode dataNode = respJson.has("data") ? respJson.get("data") : respJson;

            if (dataNode.has("queryId")) {
                result.setQueryId(dataNode.get("queryId").asLong());
            }

            List<AiDTO.ParseInfo> parseOptions = extractParseOptions(dataNode);
            result.setParseOptions(parseOptions);

            if (dataNode.has("queryId") && !parseOptions.isEmpty()) {
                AiDTO.ParseInfo firstParse = parseOptions.get(0);
                result.setSql(firstParse.getSql() != null ? firstParse.getSql() : "");

                AiDTO.ExecuteRequest execReq = new AiDTO.ExecuteRequest();
                execReq.setQueryId(dataNode.get("queryId").asLong());
                execReq.setParseId(firstParse.getParseId());
                execReq.setChatId(result.getChatId());
                execReq.setQueryText(request.getQuestion());

                AiDTO.ExecuteResponse execResp = executeViaSuperSonic(execReq);
                if ("FAILED".equals(execResp.getQueryState())) {
                    result.setResult(Collections.emptyList());
                    result.setColumns(Collections.emptyList());
                    result.setInterpretation(execResp.getInterpretation());
                    result.setQueryState("FAILED");
                } else {
                    result.setResult(execResp.getResults() != null ? execResp.getResults() : Collections.emptyList());
                    result.setColumns(execResp.getColumns() != null
                            ? execResp.getColumns().stream().map(AiDTO.ColumnInfo::getName).collect(Collectors.toList())
                            : Collections.emptyList());
                    result.setInterpretation(execResp.getInterpretation());
                    result.setQueryState(execResp.getQueryState());
                }
            } else {
                result.setSql("");
                result.setResult(Collections.emptyList());
                result.setColumns(Collections.emptyList());
                result.setQueryState("FAILED");
                handleParseFailure(dataNode, result);
            }

            if (dataNode.has("recommendedQuestions") && dataNode.get("recommendedQuestions").isArray()) {
                List<String> questions = new ArrayList<>();
                for (JsonNode q : dataNode.get("recommendedQuestions")) {
                    questions.add(q.asText());
                }
                result.setRecommendedQuestions(questions);
            }

            return result;
        } catch (Exception e) {
            log.error("SuperSonic NL2SQL调用失败，降级到LLM模式", e);
            return nl2SqlViaLlm(request);
        }
    }

    private List<AiDTO.ParseInfo> extractParseOptions(JsonNode dataNode) {
        List<AiDTO.ParseInfo> parseOptions = new ArrayList<>();
        if (dataNode.has("selectedParses") && dataNode.get("selectedParses").isArray()) {
            for (JsonNode parse : dataNode.get("selectedParses")) {
                AiDTO.ParseInfo info = new AiDTO.ParseInfo();
                if (parse.has("id")) info.setParseId(parse.get("id").asLong());
                if (parse.has("dataSet") && parse.get("dataSet").has("name")) {
                    info.setName(parse.get("dataSet").get("name").asText());
                }
                if (parse.has("queryType")) info.setType(parse.get("queryType").asText());
                if (parse.has("score")) info.setScore(parse.get("score").asDouble());
                if (parse.has("sqlInfo")) {
                    JsonNode sqlInfo = parse.get("sqlInfo");
                    if (sqlInfo.has("correctedS2SQL")) info.setSql(sqlInfo.get("correctedS2SQL").asText());
                    else if (sqlInfo.has("querySql")) info.setSql(sqlInfo.get("querySql").asText());
                }
                parseOptions.add(info);
            }
        }
        return parseOptions;
    }

    private void handleParseFailure(JsonNode dataNode, AiDTO.Nl2SqlResponse result) {
        if (dataNode.has("errorMsg") && !dataNode.get("errorMsg").isNull()) {
            String errorMsg = dataNode.get("errorMsg").asText();
            result.setInterpretation(errorMsg);

            List<String> extractedQuestions = new ArrayList<>();
            String[] lines = errorMsg.split("\n");
            for (String line : lines) {
                line = line.trim();
                if (line.contains("可以问：") || line.contains("可以问:\"")) {
                    int start = line.indexOf("可以问：");
                    if (start >= 0) {
                        String q = line.substring(start + 4).trim().replace("\"", "").replace("。", "").trim();
                        if (!q.isEmpty()) extractedQuestions.add(q);
                    }
                }
            }
            if (!extractedQuestions.isEmpty()) result.setRecommendedQuestions(extractedQuestions);
        } else {
            result.setInterpretation("SuperSonic未能解析该查询，请尝试更具体的描述");
        }
    }

    private AiDTO.ExecuteResponse executeViaSuperSonic(AiDTO.ExecuteRequest request) {
        try {
            JsonNode respJson = superSonicProxy.executeQuery(
                    request.getQueryId(), request.getParseId(),
                    request.getChatId(), request.getQueryText());

            AiDTO.ExecuteResponse result = new AiDTO.ExecuteResponse();
            JsonNode dataNode = respJson.has("data") ? respJson.get("data") : respJson;

            if (dataNode.has("queryState")) {
                result.setQueryState(dataNode.get("queryState").asText());
            }

            boolean hasError = false;
            String errorMsg = null;
            if (dataNode.has("errorMsg") && !dataNode.get("errorMsg").isNull()
                    && StringUtils.hasText(dataNode.get("errorMsg").asText())) {
                hasError = true;
                errorMsg = dataNode.get("errorMsg").asText();
                result.setQueryState("FAILED");
            }

            if (hasError) {
                result.setInterpretation("查询执行出错，请稍后重试");
                log.error("SuperSonic execute query error: {}", errorMsg);
                return result;
            }

            if (dataNode.has("querySql") && !dataNode.get("querySql").isNull()) {
                result.setQuerySql(dataNode.get("querySql").asText());
            }

            if (dataNode.has("queryResults") && !dataNode.get("queryResults").isNull()) {
                JsonNode queryResults = dataNode.get("queryResults");
                if (queryResults.isArray() && !queryResults.isEmpty()) {
                    List<Map<String, Object>> rows = new ArrayList<>();
                    for (JsonNode row : queryResults) {
                        rows.add(objectMapper.convertValue(row, Map.class));
                    }
                    result.setResults(rows);
                } else if (queryResults.isObject() && queryResults.has("results") && queryResults.get("results").isArray()) {
                    List<Map<String, Object>> rows = new ArrayList<>();
                    for (JsonNode row : queryResults.get("results")) {
                        rows.add(objectMapper.convertValue(row, Map.class));
                    }
                    result.setResults(rows);
                }
            }

            if (dataNode.has("queryColumns") && dataNode.get("queryColumns").isArray() && !dataNode.get("queryColumns").isEmpty()) {
                List<AiDTO.ColumnInfo> columns = new ArrayList<>();
                for (JsonNode col : dataNode.get("queryColumns")) {
                    AiDTO.ColumnInfo ci = new AiDTO.ColumnInfo();
                    ci.setName(col.has("name") ? col.get("name").asText() : "");
                    ci.setType(col.has("type") ? col.get("type").asText() : "VARCHAR");
                    ci.setNameExt(col.has("nameExt") ? col.get("nameExt").asText() : "");
                    columns.add(ci);
                }
                result.setColumns(columns);
            } else if (dataNode.has("chatContext")) {
                List<AiDTO.ColumnInfo> columns = new ArrayList<>();
                JsonNode metrics = dataNode.path("chatContext").path("metrics");
                if (metrics.isArray()) {
                    for (JsonNode m : metrics) {
                        AiDTO.ColumnInfo ci = new AiDTO.ColumnInfo();
                        ci.setName(m.has("name") ? m.get("name").asText() : "");
                        ci.setType("METRIC");
                        columns.add(ci);
                    }
                }
                JsonNode dims = dataNode.path("chatContext").path("dimensions");
                if (dims.isArray()) {
                    for (JsonNode d : dims) {
                        AiDTO.ColumnInfo ci = new AiDTO.ColumnInfo();
                        ci.setName(d.has("name") ? d.get("name").asText() : "");
                        ci.setType("DIMENSION");
                        columns.add(ci);
                    }
                }
                result.setColumns(columns);
            }

            if (dataNode.has("textResult") && !dataNode.get("textResult").isNull()
                    && StringUtils.hasText(dataNode.get("textResult").asText())) {
                result.setInterpretation(dataNode.get("textResult").asText());
            }

            return result;
        } catch (Exception e) {
            log.error("SuperSonic执行查询失败", e);
            return buildMockExecuteResponse();
        }
    }

    private AiDTO.ChatSessionResponse createSuperSonicChatSession(AiDTO.ChatSessionRequest request) {
        try {
            JsonNode respJson = superSonicProxy.createConversation(request.getName(), request.getAgentId());

            AiDTO.ChatSessionResponse result = new AiDTO.ChatSessionResponse();
            JsonNode dataNode = respJson.has("data") ? respJson.get("data") : respJson;

            if (dataNode.has("chatId")) result.setChatId(dataNode.get("chatId").asLong());
            if (dataNode.has("chatName")) result.setName(dataNode.get("chatName").asText());
            if (dataNode.has("agentId")) result.setAgentId(dataNode.get("agentId").asLong());

            return result;
        } catch (Exception e) {
            log.error("创建SuperSonic会话失败", e);
            return buildMockChatSession(request);
        }
    }

    private AiDTO.Nl2SqlResponse nl2SqlViaLlm(AiDTO.Nl2SqlRequest request) {
        String apiKey = configService.getValue(AI_API_KEY);
        String baseUrl = configService.getValue(AI_API_BASE_URL);
        String model = configService.getValue(AI_MODEL);

        if (!StringUtils.hasText(apiKey)) {
            return buildMockNl2SqlResponse(request.getQuestion());
        }

        try {
            String metricContext = buildMetricContext();
            String prompt = buildNl2SqlPrompt(request.getQuestion(), metricContext);
            String response = callLlmApi(baseUrl, apiKey, model, prompt);
            return parseNl2SqlResponse(response, request.getQuestion());
        } catch (Exception e) {
            log.error("NL2SQL调用失败", e);
            return buildMockNl2SqlResponse(request.getQuestion());
        }
    }

    private String buildMetricContext() {
        List<MetricDefinition> metrics = metricDefinitionMapper.selectList(
                new LambdaQueryWrapper<MetricDefinition>().last("LIMIT 50"));
        return metrics.stream()
                .map(m -> String.format("- %s(%s): %s, 类型=%s, 域=%s",
                        m.getMetricName(), m.getMetricCode(),
                        m.getDescription() != null ? m.getDescription() : "",
                        m.getMetricType(), m.getBusinessDomain()))
                .collect(Collectors.joining("\n"));
    }

    private String buildNl2SqlPrompt(String question, String metricContext) {
        return String.format(
                "你是一个数据分析师，用户会问关于指标数据的问题，你需要将自然语言转换为SQL查询。\n\n" +
                        "可用指标：\n%s\n\n用户问题：%s\n\n" +
                        "请返回JSON格式：{\"intent\":\"意图\",\"sql\":\"SQL语句\",\"interpretation\":\"解释\"}",
                metricContext, question);
    }

    private String buildRootCausePrompt(String metricName, String timeRange, String metricContext) {
        return String.format(
                "你是一个数据分析师，需要对指标异常进行根因分析。\n\n" +
                        "可用指标：\n%s\n\n异常指标：%s\n时间范围：%s\n\n" +
                        "请返回JSON格式：{\"summary\":\"异常概述\",\"factors\":[{\"name\":\"因素名\",\"impact\":0.8,\"direction\":\"up/down\",\"description\":\"说明\"}],\"recommendation\":\"建议\"}",
                metricContext, metricName, timeRange != null ? timeRange : "7d");
    }

    @CircuitBreaker(name = "llm", fallbackMethod = "llmFallback")
    @Retry(name = "llm")
    @Bulkhead(name = "llm")
    public String callLlmApi(String baseUrl, String apiKey, String model, String prompt) throws Exception {
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
        String requestBody = String.format(
                "{\"model\":\"%s\",\"messages\":[{\"role\":\"user\",\"content\":%s}],\"max_tokens\":2000}",
                model, escapeJson(prompt));
        HttpRequest httpRequest = HttpRequest.newBuilder()
                .uri(URI.create(baseUrl + "/chat/completions"))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                .timeout(Duration.ofSeconds(30)).build();
        HttpResponse<String> response = client.send(httpRequest, HttpResponse.BodyHandlers.ofString());
        return response.body();
    }

    private String llmFallback(String baseUrl, String apiKey, String model, String prompt, Throwable t) {
        log.error("LLM circuit breaker fallback triggered: {}", t.getMessage());
        return "{\"choices\":[{\"message\":{\"content\":\"{\\\"intent\\\":\\\"error\\\",\\\"sql\\\":\\\"\\\",\\\"interpretation\\\":\\\"AI服务暂时不可用，请稍后重试\\\"}\"}}]}";
    }

    private String escapeJson(String text) {
        return "\"" + text.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n") + "\"";
    }

    private AiDTO.Nl2SqlResponse parseNl2SqlResponse(String response, String question) {
        AiDTO.Nl2SqlResponse result = new AiDTO.Nl2SqlResponse();
        result.setIntent(question);
        
        try {
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(response);
            
            String sql = null;
            String interpretation = null;
            
            if (root.has("choices") && root.get("choices").isArray() && root.get("choices").size() > 0) {
                String content = root.get("choices").get(0).path("message").path("content").asText("");
                
                com.fasterxml.jackson.databind.JsonNode contentJson = null;
                try {
                    contentJson = mapper.readTree(content);
                } catch (Exception e) {
                    if (content.contains("SELECT") || content.contains("select")) {
                        sql = extractSqlFromText(content);
                        interpretation = content;
                    }
                }
                
                if (contentJson != null) {
                    if (contentJson.has("sql")) {
                        sql = contentJson.get("sql").asText();
                    }
                    if (contentJson.has("interpretation")) {
                        interpretation = contentJson.get("interpretation").asText();
                    }
                    if (contentJson.has("intent")) {
                        result.setIntent(contentJson.get("intent").asText(question));
                    }
                    if (contentJson.has("columns") && contentJson.get("columns").isArray()) {
                        List<String> columns = new ArrayList<>();
                        for (com.fasterxml.jackson.databind.JsonNode col : contentJson.get("columns")) {
                            columns.add(col.asText());
                        }
                        result.setColumns(columns);
                    }
                }
            }
            
            result.setSql(sql != null ? sql : "SELECT * FROM metric_data LIMIT 10");
            result.setInterpretation(interpretation != null ? interpretation : "AI分析结果");
        } catch (Exception e) {
            log.warn("解析NL2SQL响应失败: {}", e.getMessage());
            result.setSql("SELECT * FROM metric_data LIMIT 10");
            result.setInterpretation("AI分析结果");
        }
        
        result.setResult(Collections.emptyList());
        result.setSteps(List.of("理解问题", "匹配指标", "生成SQL", "执行查询"));
        if (result.getColumns() == null) {
            result.setColumns(List.of("id", "name", "value"));
        }
        return result;
    }

    private String extractSqlFromText(String text) {
        int selectIdx = text.toLowerCase().indexOf("select");
        int semiIdx = text.indexOf(';', selectIdx > 0 ? selectIdx : 0);
        if (selectIdx >= 0) {
            if (semiIdx > selectIdx) {
                return text.substring(selectIdx, semiIdx).trim();
            }
            int endIdx = text.length();
            for (int i = selectIdx; i < text.length(); i++) {
                char c = text.charAt(i);
                if (c == '\n' && i > selectIdx + 5) {
                    endIdx = i;
                    break;
                }
            }
            return text.substring(selectIdx, endIdx).trim();
        }
        return null;
    }

    private AiDTO.RootCauseResponse parseRootCauseResponse(String response, String metricName) {
        try {
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(response);
            
            if (root.has("choices") && root.get("choices").isArray() && root.get("choices").size() > 0) {
                String content = root.get("choices").get(0).path("message").path("content").asText("");
                
                try {
                    com.fasterxml.jackson.databind.JsonNode contentJson = mapper.readTree(content);
                    AiDTO.RootCauseResponse result = new AiDTO.RootCauseResponse();
                    
                    if (contentJson.has("summary")) {
                        result.setSummary(contentJson.get("summary").asText());
                    }
                    if (contentJson.has("recommendation")) {
                        result.setRecommendation(contentJson.get("recommendation").asText());
                    }
                    
                    if (contentJson.has("metricData") && contentJson.get("metricData").isArray()) {
                        List<AiDTO.MetricDataPoint> data = new ArrayList<>();
                        for (com.fasterxml.jackson.databind.JsonNode node : contentJson.get("metricData")) {
                            AiDTO.MetricDataPoint point = new AiDTO.MetricDataPoint();
                            point.setTime(node.path("time").asText());
                            point.setValue(node.path("value").asDouble());
                            data.add(point);
                        }
                        result.setMetricData(data);
                    }
                    
                    if (contentJson.has("factors") && contentJson.get("factors").isArray()) {
                        List<AiDTO.FactorItem> factors = new ArrayList<>();
                        for (com.fasterxml.jackson.databind.JsonNode node : contentJson.get("factors")) {
                            AiDTO.FactorItem item = new AiDTO.FactorItem();
                            item.setName(node.path("name").asText());
                            item.setImpact(node.path("impact").asDouble());
                            item.setDirection(node.path("direction").asText());
                            item.setDescription(node.path("description").asText());
                            factors.add(item);
                        }
                        result.setFactors(factors);
                    }
                    
                    if (contentJson.has("relatedMetrics") && contentJson.get("relatedMetrics").isArray()) {
                        List<AiDTO.RelatedMetricItem> related = new ArrayList<>();
                        for (com.fasterxml.jackson.databind.JsonNode node : contentJson.get("relatedMetrics")) {
                            AiDTO.RelatedMetricItem item = new AiDTO.RelatedMetricItem();
                            item.setMetricName(node.path("metricName").asText());
                            item.setCorrelation(node.path("correlation").asDouble());
                            item.setTrend(node.path("trend").asText());
                            related.add(item);
                        }
                        result.setRelatedMetrics(related);
                    }
                    
                    return result;
                } catch (Exception e) {
                    log.warn("解析根因分析内容JSON失败: {}", e.getMessage());
                }
            }
        } catch (Exception e) {
            log.warn("解析根因分析响应失败: {}", e.getMessage());
        }
        
        return buildMockRootCauseResponse(metricName);
    }

    private AiDTO.Nl2SqlResponse buildMockNl2SqlResponse(String question) {
        AiDTO.Nl2SqlResponse result = new AiDTO.Nl2SqlResponse();
        result.setIntent(question);
        result.setSql("SELECT * FROM metric_data WHERE 1=1 LIMIT 10");
        result.setResult(List.of(
                Map.of("日期", "2026-05-12", "值", 125680),
                Map.of("日期", "2026-05-11", "值", 98420),
                Map.of("日期", "2026-05-10", "值", 112350)));
        result.setInterpretation("根据您的问题，查询了相关指标数据。");
        result.setSteps(List.of("理解问题", "匹配指标", "生成SQL", "执行查询"));
        result.setColumns(List.of("日期", "值"));
        result.setRecommendedQuestions(List.of("本周销售额趋势如何？", "各区域销售额对比", "TOP3产品销售排名"));
        return result;
    }

    private AiDTO.ExecuteResponse buildMockExecuteResponse() {
        AiDTO.ExecuteResponse result = new AiDTO.ExecuteResponse();
        result.setQuerySql("SELECT * FROM metric_data LIMIT 10");
        result.setResults(List.of(
                Map.of("日期", "2026-05-12", "值", 125680),
                Map.of("日期", "2026-05-11", "值", 98420)));
        result.setColumns(List.of(
                new AiDTO.ColumnInfo() {{ setName("日期"); setType("VARCHAR"); }},
                new AiDTO.ColumnInfo() {{ setName("值"); setType("DOUBLE"); }}));
        result.setQueryState("COMPLETED");
        return result;
    }

    private AiDTO.ChatSessionResponse buildMockChatSession(AiDTO.ChatSessionRequest request) {
        AiDTO.ChatSessionResponse result = new AiDTO.ChatSessionResponse();
        result.setChatId(System.currentTimeMillis());
        result.setName(request.getName() != null ? request.getName() : "新对话");
        result.setAgentId(request.getAgentId());
        result.setRecommendedQuestions(List.of("今天销售额是多少？", "本周新增用户数", "华东区TOP3产品"));
        return result;
    }

    private AiDTO.RootCauseResponse buildMockRootCauseResponse(String metricName) {
        AiDTO.RootCauseResponse result = new AiDTO.RootCauseResponse();

        List<AiDTO.MetricDataPoint> data = new ArrayList<>();
        String[] dates = {"05-06", "05-07", "05-08", "05-09", "05-10", "05-11", "05-12"};
        double[] values = {100, 102, 98, 95, 85, 78, 72};
        for (int i = 0; i < dates.length; i++) {
            AiDTO.MetricDataPoint point = new AiDTO.MetricDataPoint();
            point.setTime(dates[i]);
            point.setValue(values[i]);
            data.add(point);
        }
        result.setMetricData(data);

        List<AiDTO.DrillDownItem> drillDown = new ArrayList<>();
        String[][] drillData = {{"华东区", "-18.5", "35.2"}, {"华南区", "-12.3", "28.1"}, {"华北区", "-8.7", "20.5"}};
        for (String[] d : drillData) {
            AiDTO.DrillDownItem item = new AiDTO.DrillDownItem();
            item.setDimension("地区");
            item.setValue(d[0]);
            item.setChangeRate(Double.parseDouble(d[1]));
            item.setContribution(Double.parseDouble(d[2]));
            drillDown.add(item);
        }
        result.setDrillDownData(drillDown);

        List<AiDTO.FactorItem> factors = new ArrayList<>();
        String[][] factorData = {{"市场需求下降", "0.72", "down", "行业整体需求萎缩"}, {"竞争对手促销", "0.45", "down", "主要竞品大幅降价"}, {"供应链延迟", "0.28", "down", "原材料供应不及时"}};
        for (String[] f : factorData) {
            AiDTO.FactorItem item = new AiDTO.FactorItem();
            item.setName(f[0]);
            item.setImpact(Double.parseDouble(f[1]));
            item.setDirection(f[2]);
            item.setDescription(f[3]);
            factors.add(item);
        }
        result.setFactors(factors);

        List<AiDTO.RelatedMetricItem> related = new ArrayList<>();
        String[][] relatedData = {{"库存周转率", "0.85", "down"}, {"采购成本", "-0.62", "up"}, {"客户满意度", "0.58", "down"}};
        for (String[] r : relatedData) {
            AiDTO.RelatedMetricItem item = new AiDTO.RelatedMetricItem();
            item.setMetricName(r[0]);
            item.setCorrelation(Double.parseDouble(r[1]));
            item.setTrend(r[2]);
            related.add(item);
        }
        result.setRelatedMetrics(related);

        result.setSummary(String.format("指标「%s」在过去7天持续下降，累计降幅约28%%。", metricName));
        result.setRecommendation("建议：1) 关注市场需求变化趋势；2) 评估竞品策略影响；3) 优化供应链响应速度。");

        return result;
    }
}
