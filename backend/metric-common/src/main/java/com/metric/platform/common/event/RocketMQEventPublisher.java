package com.metric.platform.common.event;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.rocketmq.spring.core.RocketMQTemplate;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@Primary
@RequiredArgsConstructor
@ConditionalOnBean(RocketMQTemplate.class)
public class RocketMQEventPublisher implements EventPublisher {

    private final RocketMQTemplate rocketMQTemplate;

    @Override
    public <T extends DomainEvent> void publish(String topic, T event) {
        try {
            rocketMQTemplate.convertAndSend(topic, event);
            log.info("Event published: type={}, eventId={}", event.getEventType(), event.getEventId());
        } catch (Exception e) {
            log.error("Failed to publish event: type={}, eventId={}, error={}", event.getEventType(), event.getEventId(), e.getMessage());
        }
    }
}
