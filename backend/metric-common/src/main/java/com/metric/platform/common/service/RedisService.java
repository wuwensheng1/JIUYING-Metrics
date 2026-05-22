package com.metric.platform.common.service;

import java.util.concurrent.TimeUnit;

public interface RedisService {
    void set(String key, String value, long timeout, TimeUnit unit);
    String get(String key);
    Boolean hasKey(String key);
    Long increment(String key);
    Boolean expire(String key, long timeout, TimeUnit unit);
    void delete(String key);
    void setWithNullProtection(String key, String value, long timeout, TimeUnit unit);
    String getWithNullProtection(String key);
}
