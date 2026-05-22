package com.metric.platform.core.metric.dto;

import lombok.Data;
import java.util.List;

@Data
public class MetricCatalogStatisticsDTO {
    private long totalMetrics;
    private long atomicCount;
    private long derivedCount;
    private long activeCount;
    private long planningCount;
    private long deprecatedCount;
    private List<String> domains;
    private List<String> categories;
}
