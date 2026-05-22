package com.metric.platform.common.config;

import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerConfig;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import io.github.resilience4j.bulkhead.BulkheadConfig;
import io.github.resilience4j.bulkhead.BulkheadRegistry;
import io.github.resilience4j.retry.RetryConfig;
import io.github.resilience4j.retry.RetryRegistry;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Duration;

@Configuration
@ConditionalOnClass(CircuitBreaker.class)
@Slf4j
public class ResilienceConfig {

    @Bean
    public CircuitBreakerRegistry circuitBreakerRegistry() {
        CircuitBreakerConfig defaultConfig = CircuitBreakerConfig.custom()
                .failureRateThreshold(50)
                .slowCallRateThreshold(80)
                .slowCallDurationThreshold(Duration.ofSeconds(5))
                .waitDurationInOpenState(Duration.ofSeconds(30))
                .permittedNumberOfCallsInHalfOpenState(5)
                .slidingWindowType(CircuitBreakerConfig.SlidingWindowType.COUNT_BASED)
                .slidingWindowSize(20)
                .minimumNumberOfCalls(10)
                .recordExceptions(Exception.class)
                .ignoreExceptions(IllegalArgumentException.class, IllegalStateException.class)
                .build();

        CircuitBreakerConfig supersonicConfig = CircuitBreakerConfig.from(defaultConfig)
                .failureRateThreshold(60)
                .slowCallDurationThreshold(Duration.ofSeconds(10))
                .waitDurationInOpenState(Duration.ofSeconds(60))
                .build();

        CircuitBreakerConfig dorisConfig = CircuitBreakerConfig.from(defaultConfig)
                .slowCallDurationThreshold(Duration.ofSeconds(30))
                .waitDurationInOpenState(Duration.ofSeconds(30))
                .build();

        CircuitBreakerConfig dolphinConfig = CircuitBreakerConfig.from(defaultConfig)
                .slowCallDurationThreshold(Duration.ofSeconds(10))
                .build();

        CircuitBreakerRegistry registry = CircuitBreakerRegistry.of(defaultConfig);
        registry.addConfiguration("supersonic", supersonicConfig);
        registry.addConfiguration("doris", dorisConfig);
        registry.addConfiguration("dolphin", dolphinConfig);

        registry.circuitBreaker("supersonic", supersonicConfig);
        registry.circuitBreaker("doris", dorisConfig);
        registry.circuitBreaker("dolphinScheduler", dolphinConfig);
        registry.circuitBreaker("llm", defaultConfig);
        registry.circuitBreaker("notification", defaultConfig);

        log.info("CircuitBreaker registry initialized with instances: supersonic, doris, dolphinScheduler, llm, notification");
        return registry;
    }

    @Bean
    public RetryRegistry retryRegistry() {
        RetryConfig defaultConfig = RetryConfig.custom()
                .maxAttempts(3)
                .waitDuration(Duration.ofMillis(500))
                .retryExceptions(Exception.class)
                .ignoreExceptions(IllegalArgumentException.class, IllegalStateException.class)
                .build();

        RetryConfig supersonicRetry = RetryConfig.from(defaultConfig)
                .maxAttempts(3)
                .waitDuration(Duration.ofMillis(1000))
                .build();

        RetryRegistry registry = RetryRegistry.of(defaultConfig);
        registry.addConfiguration("supersonic", supersonicRetry);

        registry.retry("supersonic", supersonicRetry);
        registry.retry("doris", defaultConfig);
        registry.retry("dolphinScheduler", defaultConfig);
        registry.retry("llm", defaultConfig);
        registry.retry("notification", defaultConfig);

        log.info("Retry registry initialized with instances: supersonic, doris, dolphinScheduler, llm, notification");
        return registry;
    }

    @Bean
    public BulkheadRegistry bulkheadRegistry() {
        BulkheadConfig defaultConfig = BulkheadConfig.custom()
                .maxConcurrentCalls(10)
                .maxWaitDuration(Duration.ofSeconds(5))
                .build();

        BulkheadConfig supersonicBulkhead = BulkheadConfig.from(defaultConfig)
                .maxConcurrentCalls(20)
                .build();

        BulkheadRegistry registry = BulkheadRegistry.of(defaultConfig);
        registry.addConfiguration("supersonic", supersonicBulkhead);

        registry.bulkhead("supersonic", supersonicBulkhead);
        registry.bulkhead("doris", defaultConfig);
        registry.bulkhead("dolphinScheduler", defaultConfig);
        registry.bulkhead("llm", defaultConfig);
        registry.bulkhead("notification", defaultConfig);

        log.info("Bulkhead registry initialized with instances: supersonic, doris, dolphinScheduler, llm, notification");
        return registry;
    }
}
