package com.metric.platform.core.alert.dto;

import lombok.Data;
import java.util.Map;

@Data
public class AlertStatisticsDTO {
    private long totalAlerts;
    private Map<String, Long> levelStats;
    private long unhandledCount;
    private long todayCount;
}
