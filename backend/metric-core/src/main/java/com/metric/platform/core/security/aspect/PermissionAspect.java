package com.metric.platform.core.security.aspect;

import com.metric.platform.common.constants.Constants;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.security.annotation.RequirePermission;
import com.metric.platform.core.security.annotation.RequireRole;
import com.metric.platform.core.system.dto.LoginResponse;
import com.metric.platform.core.system.service.AuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import com.metric.platform.common.service.RedisService;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.concurrent.TimeUnit;

@Slf4j
@Aspect
@Component
@RequiredArgsConstructor
public class PermissionAspect {

    private final AuthService authService;
    private final RedisService redisService;

    private static final long CACHE_TTL_MINUTES = 30;

    @Around("@annotation(requirePermission)")
    public Object checkPermission(ProceedingJoinPoint joinPoint, RequirePermission requirePermission) throws Throwable {
        Long userId = getCurrentUserId();
        if (userId == null) {
            throw new BusinessException(403, "权限不足: 未登录");
        }

        LoginResponse.UserInfo userInfo = getCachedUserInfo(userId);
        List<String> permissions = userInfo.getPermissions();

        if (permissions == null || !permissions.contains(requirePermission.value())) {
            throw new BusinessException(403, "权限不足: 需要 " + requirePermission.value() + " 权限");
        }

        return joinPoint.proceed();
    }

    @Around("@annotation(requireRole)")
    public Object checkRole(ProceedingJoinPoint joinPoint, RequireRole requireRole) throws Throwable {
        Long userId = getCurrentUserId();
        if (userId == null) {
            throw new BusinessException(403, "权限不足: 未登录");
        }

        LoginResponse.UserInfo userInfo = getCachedUserInfo(userId);
        List<String> roles = userInfo.getRoles();

        if (roles == null || !roles.contains(requireRole.value())) {
            throw new BusinessException(403, "权限不足: 需要 " + requireRole.value() + " 角色");
        }

        return joinPoint.proceed();
    }

    private LoginResponse.UserInfo getCachedUserInfo(Long userId) {
        String cacheKey = Constants.REDIS_USER_PREFIX + userId + ":info";
        try {
            String cached = redisService.get(cacheKey);
            if (cached != null) {
                com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
                return mapper.readValue(cached, LoginResponse.UserInfo.class);
            }
        } catch (Exception e) {
            log.warn("Failed to read user cache for userId={}: {}", userId, e.getMessage());
        }

        LoginResponse.UserInfo userInfo = authService.getCurrentUser(userId);

        try {
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            String json = mapper.writeValueAsString(userInfo);
            redisService.set(cacheKey, json, CACHE_TTL_MINUTES, TimeUnit.MINUTES);
        } catch (Exception e) {
            log.warn("Failed to cache user info for userId={}: {}", userId, e.getMessage());
        }

        return userInfo;
    }

    private Long getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getDetails() instanceof Long) {
            return (Long) authentication.getDetails();
        }
        return null;
    }
}
