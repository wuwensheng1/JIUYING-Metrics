package com.metric.platform.common.event;

import lombok.Data;
import lombok.EqualsAndHashCode;

@Data
@EqualsAndHashCode(callSuper = true)
public class MetricDeletedEvent extends DomainEvent {
    private Long metricId;
    private String metricCode;

    public MetricDeletedEvent(Long metricId, String metricCode) {
        super();
        setEventType("METRIC_DELETED");
        this.metricId = metricId;
        this.metricCode = metricCode;
    }
}
