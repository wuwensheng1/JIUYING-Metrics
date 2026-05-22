package com.metric.platform.core.ai.diagnosis;

import com.metric.platform.core.ai.dto.AiDTO;
import com.metric.platform.core.config.service.ConfigService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

@Slf4j
@Component
@RequiredArgsConstructor
public class RecommendationEngine {

    private final ConfigService configService;

    private static final String AI_API_KEY = "ai_api_key";
    private static final String AI_API_BASE_URL = "ai_api_base_url";
    private static final String AI_MODEL = "ai_model";

    public AiDTO.RecommendationDetail recommend(AiDTO.AnomalyResult anomaly,
                                                  AiDTO.RootCauseDetail rootCause,
                                                  AiDTO.CorrelationDetail correlation,
                                                  String metricName) {
        String apiKey = configService.getValue(AI_API_KEY);
        String baseUrl = configService.getValue(AI_API_BASE_URL);
        String model = configService.getValue(AI_MODEL);

        if (StringUtils.hasText(apiKey)) {
            try {
                String prompt = buildPrompt(anomaly, rootCause, correlation, metricName);
                String response = callLlmApi(baseUrl, apiKey, model, prompt);
                List<AiDTO.RecommendationItem> items = parseLlmResponse(response);
                if (!items.isEmpty()) {
                    AiDTO.RecommendationDetail detail = new AiDTO.RecommendationDetail();
                    detail.setRecommendations(items);
                    detail.setGeneratedBy("llm");
                    return detail;
                }
            } catch (Exception e) {
                log.warn("LLM增强建议失败, 降级为模板建议: {}", e.getMessage());
            }
        }

        List<AiDTO.RecommendationItem> items = generateTemplateRecommendations(
                anomaly, rootCause, correlation, metricName);
        AiDTO.RecommendationDetail detail = new AiDTO.RecommendationDetail();
        detail.setRecommendations(items);
        detail.setGeneratedBy("template");
        return detail;
    }

    private String buildPrompt(AiDTO.AnomalyResult anomaly, AiDTO.RootCauseDetail rootCause,
                                AiDTO.CorrelationDetail correlation, String metricName) {
        StringBuilder sb = new StringBuilder();
        sb.append("你是一位资深的工业数据分析专家。请根据以下结构化诊断结果，生成具体的行动建议。\n\n");
        sb.append("## 诊断结果\n");
        sb.append(String.format("- 异常指标: %s, 类型: %s, 显著性: %.1fσ, 置信度: %.2f\n",
                metricName, anomaly.getType(), anomaly.getSignificance(), anomaly.getConfidence()));
        sb.append(String.format("- 变化幅度: %.2f%%\n", anomaly.getChangeRate() * 100));

        if (rootCause != null) {
            sb.append(String.format("- 根因定位: %s (PS=%.2f)\n",
                    rootCause.getRootCause(), rootCause.getPs()));
            if (!rootCause.getCandidates().isEmpty()) {
                sb.append("- 候选根因:\n");
                for (AiDTO.RootCauseCandidate c : rootCause.getCandidates()) {
                    sb.append(String.format("  %s PS=%.2f Δ=%.0f\n", c.getCombo(), c.getPs(), c.getDelta()));
                }
            }
        }

        if (correlation != null && !correlation.getRelatedMetrics().isEmpty()) {
            sb.append("- 跨指标关联:\n");
            for (AiDTO.RelatedMetricDetail rm : correlation.getRelatedMetrics()) {
                sb.append(String.format("  %s %s%.1f%% 关联度=%.2f 合理性=%s\n",
                        rm.getMetricName(), rm.getDirection().equals("down") ? "↓" : "↑",
                        Math.abs(rm.getChangeRate()) * 100, rm.getCorrelationStrength(), rm.getPlausibility()));
            }
            sb.append(String.format("- 假设: %s\n", correlation.getHypothesis()));
        }

        if (correlation != null && correlation.isExternalFactorHint()) {
            sb.append("- 注意: 可能由外部因素导致\n");
        }

        sb.append("\n## 要求\n");
        sb.append("请生成3-5条行动建议，每条包含:\n");
        sb.append("1. priority: 紧急/重要/关注\n");
        sb.append("2. action: 可直接执行的操作步骤\n");
        sb.append("3. evidence: 依据(引用PS值/关联强度等)\n");
        sb.append("4. responsibleTeam: 建议负责团队\n");
        sb.append("\n请以JSON格式返回:\n");
        sb.append("{\"recommendations\":[{\"priority\":\"紧急\",\"action\":\"...\",\"evidence\":\"...\",\"responsibleTeam\":\"...\"}]}");

        return sb.toString();
    }

    private String callLlmApi(String baseUrl, String apiKey, String model, String prompt) throws Exception {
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

    private String escapeJson(String text) {
        return "\"" + text.replace("\\", "\\\\").replace("\"", "\\\"")
                .replace("\n", "\\n") + "\"";
    }

    private List<AiDTO.RecommendationItem> parseLlmResponse(String response) {
        List<AiDTO.RecommendationItem> items = new ArrayList<>();
        try {
            String content = response;
            int idx = response.indexOf("\"content\"");
            if (idx > 0) {
                int start = response.indexOf("\"", idx + 11) + 1;
                int end = response.indexOf("\"", start);
                if (start > 0 && end > start) {
                    content = response.substring(start, end)
                            .replace("\\n", "\n").replace("\\\"", "\"");
                }
            }

            int arrStart = content.indexOf('[');
            int arrEnd = content.lastIndexOf(']');
            if (arrStart >= 0 && arrEnd > arrStart) {
                String arr = content.substring(arrStart, arrEnd + 1);
                String[] entries = arr.split("\\{");
                for (String entry : entries) {
                    if (entry.trim().isEmpty()) continue;
                    AiDTO.RecommendationItem item = new AiDTO.RecommendationItem();
                    item.setPriority(extractField(entry, "priority"));
                    item.setAction(extractField(entry, "action"));
                    item.setEvidence(extractField(entry, "evidence"));
                    item.setResponsibleTeam(extractField(entry, "responsibleTeam"));
                    item.setConfidence(0.8);
                    item.setSpeculative(false);
                    if (item.getAction() != null && !item.getAction().isEmpty()) {
                        items.add(item);
                    }
                }
            }
        } catch (Exception e) {
            log.warn("解析LLM响应失败: {}", e.getMessage());
        }
        return items;
    }

    private String extractField(String json, String field) {
        String key = "\"" + field + "\"";
        int idx = json.indexOf(key);
        if (idx < 0) return null;
        int colon = json.indexOf(':', idx + key.length());
        if (colon < 0) return null;
        int start = json.indexOf('"', colon + 1);
        if (start < 0) return null;
        int end = json.indexOf('"', start + 1);
        if (end < 0) return null;
        return json.substring(start + 1, end);
    }

    private List<AiDTO.RecommendationItem> generateTemplateRecommendations(
            AiDTO.AnomalyResult anomaly, AiDTO.RootCauseDetail rootCause,
            AiDTO.CorrelationDetail correlation, String metricName) {
        List<AiDTO.RecommendationItem> items = new ArrayList<>();

        if (rootCause != null && !"全部".equals(rootCause.getRootCause())
                && !"未定位到显著根因".equals(rootCause.getRootCause())) {
            AiDTO.RecommendationItem item1 = new AiDTO.RecommendationItem();
            item1.setPriority("紧急");
            item1.setAction("排查" + rootCause.getRootCause() + "的" + metricName + "异常原因");
            item1.setEvidence(String.format("PS=%.2f, 超额贡献度显著", rootCause.getPs()));
            item1.setConfidence(anomaly.getConfidence());
            item1.setSpeculative(false);
            item1.setResponsibleTeam(rootCause.getRootCause().split("×")[0] + "管理部");
            items.add(item1);
        }

        if (correlation != null && !correlation.getRelatedMetrics().isEmpty()) {
            AiDTO.RelatedMetricDetail topRelated = correlation.getRelatedMetrics().get(0);
            AiDTO.RecommendationItem item2 = new AiDTO.RecommendationItem();
            item2.setPriority("重要");
            item2.setAction("检查" + topRelated.getMetricName() + "是否与" + metricName + "存在因果关联");
            item2.setEvidence(String.format("关联度=%.2f, 合理性=%s",
                    topRelated.getCorrelationStrength(), topRelated.getPlausibility()));
            item2.setConfidence(topRelated.getCorrelationStrength());
            item2.setSpeculative(topRelated.getPlausibility().equals("low"));
            item2.setResponsibleTeam("数据分析部");
            items.add(item2);
        }

        if (correlation != null && correlation.isExternalFactorHint()) {
            AiDTO.RecommendationItem item3 = new AiDTO.RecommendationItem();
            item3.setPriority("关注");
            item3.setAction("排查外部因素: 政策变化/市场波动/数据采集异常/业务操作");
            item3.setEvidence("未找到显著的维度归因或跨指标关联");
            item3.setConfidence(0.3);
            item3.setSpeculative(true);
            item3.setResponsibleTeam("综合管理部");
            items.add(item3);
        }

        if (items.isEmpty()) {
            AiDTO.RecommendationItem item = new AiDTO.RecommendationItem();
            item.setPriority("关注");
            item.setAction("持续监控" + metricName + "的变化趋势");
            item.setEvidence(String.format("变化率=%.2f%%", anomaly.getChangeRate() * 100));
            item.setConfidence(0.5);
            item.setSpeculative(false);
            item.setResponsibleTeam("数据监控组");
            items.add(item);
        }

        return items;
    }
}
