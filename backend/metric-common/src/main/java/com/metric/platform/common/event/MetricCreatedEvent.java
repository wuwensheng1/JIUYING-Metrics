package com.metric.platform.common.event;

import lombok.Data;
import lombok.EqualsAndHashCode;

@Data
@EqualsAndHashCode(callSuper = true)
public class MetricCreatedEvent extends DomainEvent {
    private Long metricId;
    private String metricCode;
    private String metricName;
    private String metricType;

    public MetricCreatedEvent(Long metricId, String metricCode, String metricName, String metricType) {
        super();
        setEventType("METRIC_CREATED");
        this.metricId = metricId;
        this.metricCode = metricCode;
        this.metricName = metricName;
        this.metricType = metricType;
    }
}
