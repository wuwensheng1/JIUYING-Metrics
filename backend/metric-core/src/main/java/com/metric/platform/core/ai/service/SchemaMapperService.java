package com.metric.platform.core.ai.service;

import java.util.List;
import java.util.Map;

public interface SchemaMapperService {

    String rewriteQuery(String originalQuery);

    Map<String, Object> mapMetricTerm(String term);

    List<Map<String, Object>> getMetricTermMappings();

    void addMetricTermMapping(String alias, String standardName, String metricCode);

    void updateMetricTermMapping(String alias, String standardName, String metricCode);

    void deleteMetricTermMapping(String alias);

    Map<String, Object> rewriteQueryWithDetails(String originalQuery);

    void refreshMappings();
}
