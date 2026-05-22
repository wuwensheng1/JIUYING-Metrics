package com.metric.platform.core.event;

import com.metric.platform.common.event.MetricCreatedEvent;
import com.metric.platform.common.event.MetricDeletedEvent;
import com.metric.platform.common.event.MetricUpdatedEvent;
import lombok.extern.slf4j.Slf4j;
import org.apache.rocketmq.spring.annotation.RocketMQMessageListener;
import org.apache.rocketmq.spring.core.RocketMQListener;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@ConditionalOnBean(name = "rocketMQTemplate")
public class MetricEventConsumer {

    @Component
    @RocketMQMessageListener(topic = "metric-events", consumerGroup = "metric-consumer-group")
    @ConditionalOnBean(name = "rocketMQTemplate")
    static class MetricCreatedConsumer implements RocketMQListener<MetricCreatedEvent> {
        @Override
        public void onMessage(MetricCreatedEvent event) {
            log.info("Consumed MetricCreatedEvent: metricId={}, code={}", event.getMetricId(), event.getMetricCode());
        }
    }

    @Component
    @RocketMQMessageListener(topic = "metric-events", consumerGroup = "metric-update-consumer-group")
    @ConditionalOnBean(name = "rocketMQTemplate")
    static class MetricUpdatedConsumer implements RocketMQListener<MetricUpdatedEvent> {
        @Override
        public void onMessage(MetricUpdatedEvent event) {
            log.info("Consumed MetricUpdatedEvent: metricId={}, code={}", event.getMetricId(), event.getMetricCode());
        }
    }

    @Component
    @RocketMQMessageListener(topic = "metric-events", consumerGroup = "metric-delete-consumer-group")
    @ConditionalOnBean(name = "rocketMQTemplate")
    static class MetricDeletedConsumer implements RocketMQListener<MetricDeletedEvent> {
        @Override
        public void onMessage(MetricDeletedEvent event) {
            log.info("Consumed MetricDeletedEvent: metricId={}, code={}", event.getMetricId(), event.getMetricCode());
        }
    }
}
