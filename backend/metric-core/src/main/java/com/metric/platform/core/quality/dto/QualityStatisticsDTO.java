package com.metric.platform.core.quality.dto;

import lombok.Data;

@Data
public class QualityStatisticsDTO {
    private int totalRules;
    private int activeRules;
    private double complianceRate;
    private int totalDetections;
    private int passCount;
    private int failCount;
}
