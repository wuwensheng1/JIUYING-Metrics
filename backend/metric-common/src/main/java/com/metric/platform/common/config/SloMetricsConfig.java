package com.metric.platform.common.config;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SloMetricsConfig {

    @Bean
    public Timer apiLatencyTimer(MeterRegistry registry) {
        return Timer.builder("metric.platform.api.latency")
                .description("API request latency")
                .tag("endpoint", "default")
                .publishPercentiles(0.5, 0.9, 0.95, 0.99)
                .publishPercentileHistogram()
                .register(registry);
    }

    @Bean
    public Counter apiSuccessCounter(MeterRegistry registry) {
        return Counter.builder("metric.platform.api.success.total")
                .description("Total successful API requests")
                .register(registry);
    }

    @Bean
    public Counter sloApiErrorCounter(MeterRegistry registry) {
        return Counter.builder("metric.platform.api.error.total")
                .description("Total failed API requests")
                .register(registry);
    }
}
