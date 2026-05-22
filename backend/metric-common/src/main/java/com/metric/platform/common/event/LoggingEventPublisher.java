package com.metric.platform.common.event;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class LoggingEventPublisher implements EventPublisher {

    @Override
    public <T extends DomainEvent> void publish(String topic, T event) {
        log.info("Event logged (no MQ): topic={}, type={}, eventId={}", topic, event.getEventType(), event.getEventId());
    }
}
