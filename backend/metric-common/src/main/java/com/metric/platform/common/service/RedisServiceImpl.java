package com.metric.platform.common.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class RedisServiceImpl implements RedisService {
    private final StringRedisTemplate redisTemplate;

    private static final String NULL_CACHE_VALUE = "NULL_CACHE_MARKER";
    private static final long NULL_CACHE_TTL_SECONDS = 300;
    private static final long BASE_TTL_SECONDS = 3600;

    @Override
    public void set(String key, String value, long timeout, TimeUnit unit) {
        redisTemplate.opsForValue().set(key, value, timeout, unit);
    }

    @Override
    public String get(String key) {
        return redisTemplate.opsForValue().get(key);
    }

    @Override
    public Boolean hasKey(String key) {
        return redisTemplate.hasKey(key);
    }

    @Override
    public Long increment(String key) {
        return redisTemplate.opsForValue().increment(key);
    }

    @Override
    public Boolean expire(String key, long timeout, TimeUnit unit) {
        return redisTemplate.expire(key, timeout, unit);
    }

    @Override
    public void delete(String key) {
        redisTemplate.delete(key);
    }

    @Override
    public void setWithNullProtection(String key, String value, long timeout, TimeUnit unit) {
        if (value == null) {
            set(key, NULL_CACHE_VALUE, NULL_CACHE_TTL_SECONDS, TimeUnit.SECONDS);
        } else {
            long jitter = (long) (Math.random() * 300);
            set(key, value, timeout + jitter, TimeUnit.MILLISECONDS);
        }
    }

    @Override
    public String getWithNullProtection(String key) {
        String value = get(key);
        if (NULL_CACHE_VALUE.equals(value)) {
            return null;
        }
        return value;
    }
}
