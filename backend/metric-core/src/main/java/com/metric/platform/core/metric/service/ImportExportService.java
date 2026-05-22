package com.metric.platform.core.metric.service;

import java.util.Map;

public interface ImportExportService {
    String exportOrganization();

    Map<String, Object> importOrganization(String csvContent);
}
