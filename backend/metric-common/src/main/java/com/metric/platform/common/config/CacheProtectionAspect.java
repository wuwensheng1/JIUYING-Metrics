package com.metric.platform.common.config;

import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.stereotype.Component;

@Slf4j
@Aspect
@Component
public class CacheProtectionAspect {

    @Around("execution(* com.metric.platform.common.service.RedisServiceImpl.*(..))")
    public Object protectRedisOperation(ProceedingJoinPoint joinPoint) {
        try {
            return joinPoint.proceed();
        } catch (Throwable e) {
            String method = joinPoint.getSignature().getName();
            log.warn("Redis operation failed, falling back: method={}, error={}", method, e.getMessage());
            return null;
        }
    }
}
