package com.metric.platform.common.event;

import lombok.Data;
import java.io.Serializable;
import java.time.LocalDateTime;

@Data
public abstract class DomainEvent implements Serializable {
    private String eventId;
    protected String eventType;
    private LocalDateTime occurredAt;
    private String source;

    protected DomainEvent() {
        this.eventId = java.util.UUID.randomUUID().toString();
        this.occurredAt = LocalDateTime.now();
        this.source = "metric-platform";
    }
}
