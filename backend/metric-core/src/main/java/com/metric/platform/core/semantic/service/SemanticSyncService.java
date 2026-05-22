package com.metric.platform.core.semantic.service;

import java.util.Map;

public interface SemanticSyncService {

    void syncAll();

    void syncAll(String type);

    void syncMetric(Long metricId, String operation);

    void syncDimension(Long dimensionId, String operation);

    void syncDataSource(Long dataSourceId, String operation);

    Map<String, Object> getSyncStatus();

    void initSuperSonic();

    int pullMetricsFromSuperSonic();

    int pullDimensionsFromSuperSonic();

    int pullAllFromSuperSonic();

    Map<String, Object> getSemanticDiff();

    void syncFromSuperSonic(String metricCode);

    void syncBidirectional(Long metricId);

    void fullBidirectionalSync();
}
