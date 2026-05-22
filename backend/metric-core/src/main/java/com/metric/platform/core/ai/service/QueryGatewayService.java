package com.metric.platform.core.ai.service;

import com.metric.platform.core.ai.dto.AiDTO;
import java.util.List;
import java.util.Map;

public interface QueryGatewayService {

    AiDTO.Nl2SqlResponse query(String question, Long chatId, Long agentId);

    AiDTO.Nl2SqlResponse query(String question, Long chatId, Long agentId, String dataSourceCode);

    List<Map<String, Object>> queryMetricData(String metricCode, String startDate, String endDate, String groupBy);

    List<Map<String, Object>> queryMetricComparison(String metricCode, String dimension, String startDate, String endDate);

    List<Map<String, Object>> queryMetricTrend(String metricCode, String months);

    boolean isSuperSonicAvailable();
}
