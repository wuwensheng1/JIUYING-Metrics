package com.metric.platform.core.ai.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.metric.platform.core.ai.dto.AiDTO;
import com.metric.platform.core.ai.diagnosis.RootCauseStrategy;
import com.metric.platform.core.ai.service.MetricParserService;
import com.metric.platform.core.ai.service.QueryGatewayService;
import com.metric.platform.core.ai.service.SchemaMapperService;
import com.metric.platform.core.ai.service.SuperSonicProxyService;
import com.metric.platform.core.datasource.service.DynamicDataSourceService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class QueryGatewayServiceImpl implements QueryGatewayService {

    private final SuperSonicProxyService superSonicProxy;
    private final JdbcTemplate jdbcTemplate;
    private final SchemaMapperService schemaMapperService;
    private final MetricParserService metricParserService;
    private final DynamicDataSourceService dynamicDataSourceService;
    private final RootCauseStrategy rootCauseStrategy;

    @Override
    public AiDTO.Nl2SqlResponse query(String question, Long chatId, Long agentId) {
        return query(question, chatId, agentId, null);
    }

    @Override
    public AiDTO.Nl2SqlResponse query(String question, Long chatId, Long agentId, String dataSourceCode) {
        String rewrittenQuestion = schemaMapperService.rewriteQuery(question);
        if (!rewrittenQuestion.equals(question)) {
            log.info("Schema mapping: '{}' -> '{}'", question, rewrittenQuestion);
        }

        if (metricParserService.canParse(question)) {
            AiDTO.Nl2SqlResponse parsed = metricParserService.parseAndQuery(question);
            if (parsed != null && "SUCCESS".equals(parsed.getQueryState())) {
                log.info("MetricParser handled query: {}", question);
                return parsed;
            }
        }

        if (rootCauseStrategy.canHandle(question)) {
            AiDTO.Nl2SqlResponse diagnosis = rootCauseStrategy.diagnose(question);
            if (diagnosis != null) {
                log.info("RootCauseStrategy handled query: {}", question);
                return diagnosis;
            }
        }

        if (dataSourceCode != null && !dataSourceCode.isEmpty()) {
            return queryViaDataSource(rewrittenQuestion, dataSourceCode);
        }

        if (isSuperSonicAvailable()) {
            try {
                return queryViaSuperSonic(rewrittenQuestion, chatId, agentId);
            } catch (Exception e) {
                log.warn("SuperSonic query failed, falling back to local: {}", e.getMessage());
            }
        }
        return queryFallback(question);
    }

    @Override
    public List<Map<String, Object>> queryMetricData(String metricCode, String startDate, String endDate, String groupBy) {
        if (isSuperSonicAvailable()) {
            try {
                String question = String.format("查询%s从%s到%s的指标数据", metricCode, startDate, endDate);
                if (groupBy != null) {
                    question += "，按" + groupBy + "分组";
                }
                AiDTO.Nl2SqlResponse resp = queryViaSuperSonic(question, System.currentTimeMillis(), superSonicProxy.getAgentId());
                if (resp.getResult() != null && !resp.getResult().isEmpty()) {
                    return resp.getResult();
                }
            } catch (Exception e) {
                log.warn("SuperSonic metric data query failed: {}", e.getMessage());
            }
        }
        return queryMetricDataLocal(metricCode, startDate, endDate, groupBy);
    }

    @Override
    public List<Map<String, Object>> queryMetricComparison(String metricCode, String dimension, String startDate, String endDate) {
        if (isSuperSonicAvailable()) {
            try {
                String question = String.format("按%s对比%s从%s到%s的指标值和环比变化", dimension, metricCode, startDate, endDate);
                AiDTO.Nl2SqlResponse resp = queryViaSuperSonic(question, System.currentTimeMillis(), superSonicProxy.getAgentId());
                if (resp.getResult() != null && !resp.getResult().isEmpty()) {
                    return resp.getResult();
                }
            } catch (Exception e) {
                log.warn("SuperSonic comparison query failed: {}", e.getMessage());
            }
        }
        return queryMetricDataLocal(metricCode, startDate, endDate, dimension);
    }

    @Override
    public List<Map<String, Object>> queryMetricTrend(String metricCode, String months) {
        if (isSuperSonicAvailable()) {
            try {
                String question = String.format("最近%s个月%s的趋势变化", months, metricCode);
                AiDTO.Nl2SqlResponse resp = queryViaSuperSonic(question, System.currentTimeMillis(), superSonicProxy.getAgentId());
                if (resp.getResult() != null && !resp.getResult().isEmpty()) {
                    return resp.getResult();
                }
            } catch (Exception e) {
                log.warn("SuperSonic trend query failed: {}", e.getMessage());
            }
        }
        return queryMetricDataLocal(metricCode, null, null, "stat_date");
    }

    @Override
    public boolean isSuperSonicAvailable() {
        return superSonicProxy.isEnabled();
    }

    private AiDTO.Nl2SqlResponse queryViaSuperSonic(String question, Long chatId, Long agentId) {
        Long effectiveChatId = chatId != null ? chatId : System.currentTimeMillis();
        Long effectiveAgentId = agentId != null ? agentId : superSonicProxy.getAgentId();

        JsonNode respJson = superSonicProxy.parseQuery(question, effectiveChatId, effectiveAgentId);
        if (respJson == null) {
            throw new RuntimeException("Parse returned null");
        }

        JsonNode parseResult = respJson.has("data") ? respJson.get("data") : respJson;

        AiDTO.Nl2SqlResponse response = new AiDTO.Nl2SqlResponse();
        response.setIntent(question);
        response.setSteps(List.of("意图识别", "SQL生成", "查询执行", "结果解读"));
        response.setChatId(effectiveChatId);

        String state = parseResult.path("state").asText("");
        response.setQueryState(state);

        if (parseResult.has("queryId")) {
            response.setQueryId(parseResult.get("queryId").asLong());
        }

        JsonNode selectedParses = parseResult.path("selectedParses");
        if (selectedParses.isArray() && selectedParses.size() > 0) {
            JsonNode parse = selectedParses.get(0);
            Long queryId = parseResult.path("queryId").asLong();
            Long parseId = parse.path("id").asLong();

            if (parse.has("sqlInfo")) {
                JsonNode sqlInfo = parse.get("sqlInfo");
                if (sqlInfo.has("correctedS2SQL")) {
                    response.setSql(sqlInfo.get("correctedS2SQL").asText(""));
                } else if (sqlInfo.has("querySql")) {
                    response.setSql(sqlInfo.get("querySql").asText(""));
                }
            }

            JsonNode executeResult = superSonicProxy.executeQuery(queryId, parseId, effectiveChatId, question);
            if (executeResult != null) {
                JsonNode execData = executeResult.has("data") ? executeResult.get("data") : executeResult;

                if (execData.has("queryState")) {
                    response.setQueryState(execData.get("queryState").asText());
                }
                if (execData.has("errorMsg") && !execData.get("errorMsg").isNull()
                        && execData.get("errorMsg").asText("") != null && !execData.get("errorMsg").asText("").isEmpty()) {
                    response.setQueryState("FAILED");
                    response.setInterpretation("查询执行出错，请调整查询条件");
                    log.error("Query execution error: {}", execData.get("errorMsg").asText());
                    return response;
                }

                if (execData.has("querySql") && !execData.get("querySql").isNull()) {
                    if (response.getSql() == null || response.getSql().isEmpty()) {
                        response.setSql(execData.get("querySql").asText(""));
                    }
                }

                JsonNode queryResults = execData.path("queryResults");
                if (queryResults.isArray() && !queryResults.isEmpty()) {
                    List<Map<String, Object>> result = new ArrayList<>();
                    List<String> columns = new ArrayList<>();
                    for (JsonNode row : queryResults) {
                        Map<String, Object> map = new LinkedHashMap<>();
                        if (columns.isEmpty()) {
                            row.fieldNames().forEachRemaining(columns::add);
                        }
                        row.fieldNames().forEachRemaining(key -> map.put(key, convertValue(row.get(key))));
                        result.add(map);
                    }
                    response.setResult(result);
                    response.setColumns(columns);
                }

                if (execData.has("textResult") && !execData.get("textResult").isNull()
                        && execData.get("textResult").asText("") != null && !execData.get("textResult").asText("").isEmpty()) {
                    response.setInterpretation(execData.get("textResult").asText());
                }
            }

            String dataSetName = parse.path("dataSet").path("name").asText("");
            if (response.getInterpretation() == null || response.getInterpretation().isEmpty()) {
                response.setInterpretation("数据集: " + dataSetName);
            }
        } else {
            response.setQueryState("FAILED");
            if (parseResult.has("errorMsg") && !parseResult.get("errorMsg").isNull()) {
                log.error("Query parse error: {}", parseResult.get("errorMsg").asText());
                response.setInterpretation("查询解析失败，请调整问题表述");
            } else {
                response.setInterpretation("SuperSonic未能解析该查询");
            }
        }

        JsonNode recommendedQuestions = parseResult.path("recommendedQuestions");
        if (recommendedQuestions.isArray()) {
            List<String> questions = new ArrayList<>();
            recommendedQuestions.forEach(q -> questions.add(q.asText()));
            response.setRecommendedQuestions(questions);
        }

        return response;
    }

    private AiDTO.Nl2SqlResponse queryFallback(String question) {
        List<Map<String, Object>> dsList = dynamicDataSourceService.listDataSources();
        for (Map<String, Object> ds : dsList) {
            String code = (String) ds.get("code");
            String status = (String) ds.get("status");
            if ("connected".equals(status)) {
                try {
                    return queryViaDataSource(question, code);
                } catch (Exception e) {
                    log.debug("Data source {} query failed: {}", code, e.getMessage());
                }
            }
        }

        AiDTO.Nl2SqlResponse response = new AiDTO.Nl2SqlResponse();
        response.setQueryState("FALLBACK");
        response.setInterpretation("SuperSonic 服务不可用，请稍后重试");
        return response;
    }

    private AiDTO.Nl2SqlResponse queryViaDataSource(String question, String dataSourceCode) {
        AiDTO.Nl2SqlResponse response = new AiDTO.Nl2SqlResponse();
        response.setIntent(question);
        response.setSteps(List.of("Schema映射", "意图识别", "数据源路由[" + dataSourceCode + "]", "查询执行", "结果解读"));

        try {
            Map<String, Object> dsStatus = dynamicDataSourceService.getDataSourceStatus(dataSourceCode);
            if (!Boolean.TRUE.equals(dsStatus.get("connected"))) {
                response.setQueryState("FAILED");
                response.setInterpretation("数据源 '" + dataSourceCode + "' 未连接");
                return response;
            }

            String sql = "SELECT * FROM metric_value_daily ORDER BY stat_date DESC LIMIT 20";
            List<Map<String, Object>> results = dynamicDataSourceService.query(dataSourceCode, sql);

            response.setQueryState("SUCCESS");
            response.setSql(sql);
            response.setResult(results);
            if (!results.isEmpty()) {
                response.setColumns(new ArrayList<>(results.get(0).keySet()));
            }
            response.setInterpretation(String.format("通过数据源[%s]查询到 %d 条数据", dataSourceCode, results.size()));
        } catch (Exception e) {
            log.error("Data source query failed", e);
            response.setQueryState("FAILED");
            response.setInterpretation("数据源查询失败，请稍后重试");
        }

        return response;
    }

    private List<Map<String, Object>> queryMetricDataLocal(String metricCode, String startDate, String endDate, String groupBy) {
        List<Object> params = new ArrayList<>();

        if (groupBy != null) {
            StringBuilder sql = new StringBuilder("SELECT ");
            switch (groupBy) {
                case "business_domain":
                    sql.append("business_domain, stat_date, SUM(metric_value) AS metric_value, AVG(mom_change) AS mom_change");
                    break;
                case "metric_code":
                    sql.append("metric_code, metric_name, stat_date, SUM(metric_value) AS metric_value, AVG(mom_change) AS mom_change");
                    break;
                default:
                    sql.append("stat_date, SUM(metric_value) AS metric_value, AVG(mom_change) AS mom_change");
            }
            sql.append(" FROM metric_value_daily WHERE 1=1");
            if (metricCode != null) {
                sql.append(" AND metric_code = ?");
                params.add(metricCode);
            }
            if (startDate != null) {
                sql.append(" AND stat_date >= ?");
                params.add(startDate);
            }
            if (endDate != null) {
                sql.append(" AND stat_date <= ?");
                params.add(endDate);
            }
            switch (groupBy) {
                case "business_domain":
                    sql.append(" GROUP BY business_domain, stat_date");
                    break;
                case "metric_code":
                    sql.append(" GROUP BY metric_code, metric_name, stat_date");
                    break;
                default:
                    sql.append(" GROUP BY stat_date");
            }
            sql.append(" ORDER BY stat_date DESC LIMIT 100");
            return jdbcTemplate.queryForList(sql.toString(), params.toArray());
        }

        StringBuilder sql = new StringBuilder("SELECT * FROM metric_value_daily WHERE 1=1");
        if (metricCode != null) {
            sql.append(" AND metric_code = ?");
            params.add(metricCode);
        }
        if (startDate != null) {
            sql.append(" AND stat_date >= ?");
            params.add(startDate);
        }
        if (endDate != null) {
            sql.append(" AND stat_date <= ?");
            params.add(endDate);
        }
        sql.append(" ORDER BY stat_date DESC LIMIT 100");
        return jdbcTemplate.queryForList(sql.toString(), params.toArray());
    }

    private Object convertValue(JsonNode node) {
        if (node.isNumber()) return node.numberValue();
        if (node.isBoolean()) return node.booleanValue();
        return node.asText();
    }
}
