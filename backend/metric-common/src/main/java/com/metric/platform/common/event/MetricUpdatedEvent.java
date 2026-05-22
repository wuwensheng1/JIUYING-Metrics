package com.metric.platform.common.event;

import lombok.Data;
import lombok.EqualsAndHashCode;

@Data
@EqualsAndHashCode(callSuper = true)
public class MetricUpdatedEvent extends DomainEvent {
    private Long metricId;
    private String metricCode;
    private String updatedBy;

    public MetricUpdatedEvent(Long metricId, String metricCode, String updatedBy) {
        super();
        setEventType("METRIC_UPDATED");
        this.metricId = metricId;
        this.metricCode = metricCode;
        this.updatedBy = updatedBy;
    }
}
