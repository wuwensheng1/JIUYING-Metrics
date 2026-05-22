package com.metric.platform.common.event;

import lombok.Data;
import lombok.EqualsAndHashCode;

@Data
@EqualsAndHashCode(callSuper = true)
public class AlertTriggeredEvent extends DomainEvent {
    private Long ruleId;
    private String ruleName;
    private Long metricId;
    private String metricName;
    private String level;

    public AlertTriggeredEvent(Long ruleId, String ruleName, Long metricId, String metricName, String level) {
        super();
        setEventType("ALERT_TRIGGERED");
        this.ruleId = ruleId;
        this.ruleName = ruleName;
        this.metricId = metricId;
        this.metricName = metricName;
        this.level = level;
    }
}
