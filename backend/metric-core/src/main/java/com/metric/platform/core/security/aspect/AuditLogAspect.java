package com.metric.platform.core.security.aspect;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.util.IpUtil;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.infra.persistence.mapper.AuditLogMapper;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.annotation.AfterReturning;
import org.aspectj.lang.annotation.AfterThrowing;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

@Aspect
@Component
@Slf4j
@RequiredArgsConstructor
public class AuditLogAspect {

    private final AuditLogMapper auditLogMapper;
    private final ObjectMapper objectMapper;

    @AfterReturning("@annotation(auditLog)")
    public void afterReturning(JoinPoint joinPoint, AuditLog auditLog) {
        saveAuditLog(joinPoint, auditLog, "success", null);
    }

    @AfterThrowing(pointcut = "@annotation(auditLog)", throwing = "ex")
    public void afterThrowing(JoinPoint joinPoint, AuditLog auditLog, Throwable ex) {
        saveAuditLog(joinPoint, auditLog, "fail", ex.getMessage());
    }

    private void saveAuditLog(JoinPoint joinPoint, AuditLog auditLog, String result, String errorMsg) {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            String username = "anonymous";
            Long userId = null;
            if (authentication != null && authentication.isAuthenticated()) {
                username = authentication.getName();
                if (authentication.getDetails() instanceof Long) {
                    userId = (Long) authentication.getDetails();
                }
            }

            String ip = getRequestIp();

            Map<String, Object> detailMap = new HashMap<>();
            detailMap.put("action", auditLog.action());
            detailMap.put("module", auditLog.module());
            detailMap.put("description", auditLog.description());
            detailMap.put("method", joinPoint.getSignature().toShortString());
            detailMap.put("result", result);
            if (userId != null) {
                detailMap.put("userId", userId);
            }
            try {
                String argsStr = Arrays.stream(joinPoint.getArgs())
                        .map(arg -> {
                            if (arg instanceof HttpServletRequest) return "HttpServletRequest";
                            return String.valueOf(arg);
                        })
                        .reduce((a, b) -> a + ", " + b)
                        .orElse("");
                if (argsStr.length() > 500) {
                    argsStr = argsStr.substring(0, 500) + "...";
                }
                detailMap.put("args", argsStr);
            } catch (Exception e) {
                detailMap.put("args", "unable to serialize");
            }
            if (errorMsg != null) {
                detailMap.put("errorMsg", errorMsg);
            }
            detailMap.put("timestamp", LocalDateTime.now().toString());

            com.metric.platform.infra.persistence.entity.AuditLog entity = new com.metric.platform.infra.persistence.entity.AuditLog();
            entity.setOperator(username);
            entity.setOperationType(auditLog.action());
            entity.setTargetObject(auditLog.module());
            entity.setDetail(objectMapper.writeValueAsString(detailMap));
            entity.setIpAddress(ip);
            entity.setCreatedAt(LocalDateTime.now());
            auditLogMapper.insert(entity);
        } catch (Exception e) {
            log.error("Failed to save audit log: {}", e.getMessage());
        }
    }

    private String getRequestIp() {
        try {
            ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attributes != null) {
                return IpUtil.getClientIp(attributes.getRequest());
            }
        } catch (Exception e) {
            log.warn("Failed to get request IP: {}", e.getMessage());
        }
        return "unknown";
    }
}
