package com.metric.platform.core.metric.dto;

import lombok.Data;

@Data
public class MetricBriefDTO {
    private Long id;
    private String metricCode;
    private String metricName;
    private String businessDomain;
    private Integer score;
}
