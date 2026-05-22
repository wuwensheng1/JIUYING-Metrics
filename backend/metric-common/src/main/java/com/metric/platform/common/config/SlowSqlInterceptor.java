package com.metric.platform.common.config;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import lombok.extern.slf4j.Slf4j;
import org.apache.ibatis.executor.Executor;
import org.apache.ibatis.mapping.MappedStatement;
import org.apache.ibatis.plugin.*;
import org.apache.ibatis.session.ResultHandler;
import org.apache.ibatis.session.RowBounds;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.Properties;

@Slf4j
@Component
@Intercepts({
    @Signature(type = Executor.class, method = "query", args = {MappedStatement.class, Object.class, RowBounds.class, ResultHandler.class}),
    @Signature(type = Executor.class, method = "update", args = {MappedStatement.class, Object.class})
})
public class SlowSqlInterceptor implements Interceptor {

    private final MeterRegistry meterRegistry;
    private final long slowSqlThreshold;

    private volatile Counter slowSqlCounter;

    public SlowSqlInterceptor(MeterRegistry meterRegistry,
                              @Value("${monitoring.slow-sql-threshold-ms:3000}") long slowSqlThreshold) {
        this.meterRegistry = meterRegistry;
        this.slowSqlThreshold = slowSqlThreshold;
    }

    @Override
    public Object intercept(Invocation invocation) throws Throwable {
        long start = System.currentTimeMillis();
        try {
            return invocation.proceed();
        } finally {
            long elapsed = System.currentTimeMillis() - start;
            if (elapsed > slowSqlThreshold) {
                MappedStatement ms = (MappedStatement) invocation.getArgs()[0];
                String sqlId = ms.getId();
                log.warn("Slow SQL detected: id={}, elapsed={}ms, threshold={}ms", sqlId, elapsed, slowSqlThreshold);
                getSlowSqlCounter().increment();
            }
        }
    }

    private Counter getSlowSqlCounter() {
        if (slowSqlCounter == null) {
            slowSqlCounter = Counter.builder("metric.platform.slow.sql.count")
                    .description("Number of slow SQL queries detected")
                    .register(meterRegistry);
        }
        return slowSqlCounter;
    }

    @Override
    public Object plugin(Object target) {
        return Plugin.wrap(target, this);
    }

    @Override
    public void setProperties(Properties properties) {
    }
}
