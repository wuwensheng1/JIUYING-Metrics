package com.metric.platform.common.config;

import com.metric.platform.common.util.IpUtil;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import com.metric.platform.common.service.RedisService;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

@Slf4j
@Component
@RequiredArgsConstructor
public class RateLimitFilter extends OncePerRequestFilter {

    private final RedisService redisService;

    private static final int MAX_REQUESTS_PER_MINUTE = 60;
    private static final int MAX_REQUESTS_PER_MINUTE_AUTH = 10;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String path = request.getRequestURI();

        if (path.contains("/auth/login") || path.contains("/auth/register") || path.contains("/auth/refresh")) {
            String clientIp = IpUtil.getClientIp(request);
            String key = "rate_limit:auth:" + clientIp;
            if (!tryAcquire(key, MAX_REQUESTS_PER_MINUTE_AUTH)) {
                sendRateLimitResponse(response);
                return;
            }
        } else if (!path.contains("/actuator") && !path.contains("/doc.html") && !path.contains("/v3/api-docs")) {
            String clientIp = IpUtil.getClientIp(request);
            String key = "rate_limit:api:" + clientIp;
            if (!tryAcquire(key, MAX_REQUESTS_PER_MINUTE)) {
                sendRateLimitResponse(response);
                return;
            }
        }

        filterChain.doFilter(request, response);
    }

    private boolean tryAcquire(String key, int maxRequests) {
        Long count = redisService.increment(key);
        if (count != null && count == 1) {
            redisService.expire(key, 1, TimeUnit.MINUTES);
        }
        return count == null || count <= maxRequests;
    }

    private void sendRateLimitResponse(HttpServletResponse response) throws IOException {
        response.setContentType("application/json;charset=UTF-8");
        response.setStatus(429);
        response.getWriter().write("{\"code\":429,\"message\":\"请求过于频繁，请稍后重试\",\"data\":null}");
    }
}
