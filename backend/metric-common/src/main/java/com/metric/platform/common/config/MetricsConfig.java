package com.metric.platform.common.config;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MetricsConfig {

    @Bean
    public Timer apiRequestTimer(MeterRegistry registry) {
        return Timer.builder("api.request.duration")
                .description("API request duration")
                .tag("type", "rest")
                .register(registry);
    }

    @Bean
    public Counter apiErrorCounter(MeterRegistry registry) {
        return Counter.builder("api.error.count")
                .description("API error count")
                .tag("type", "server")
                .register(registry);
    }

    @Bean
    public Counter loginCounter(MeterRegistry registry) {
        return Counter.builder("auth.login.count")
                .description("User login count")
                .register(registry);
    }

    @Bean
    public Counter metricOperationCounter(MeterRegistry registry) {
        return Counter.builder("metric.operation.count")
                .description("Metric CRUD operation count")
                .register(registry);
    }
}
