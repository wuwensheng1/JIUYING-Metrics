package com.metric.platform.common.event;

public interface EventPublisher {
    <T extends DomainEvent> void publish(String topic, T event);
}
