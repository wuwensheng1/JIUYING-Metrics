package com.metric.platform.core.metric.service;

import java.util.Map;

public interface VersionService {
    void rollback(Long metricId, Long versionId);
    Map<String, Object> getVersions(Long metricId);
}
