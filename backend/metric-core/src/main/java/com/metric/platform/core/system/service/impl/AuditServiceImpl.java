package com.metric.platform.core.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.system.dto.AuditLogCreateRequest;
import com.metric.platform.core.system.service.AuditService;
import com.metric.platform.infra.persistence.entity.AuditLog;
import com.metric.platform.infra.persistence.mapper.AuditLogMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Service
@RequiredArgsConstructor
public class AuditServiceImpl implements AuditService {

    private final AuditLogMapper auditLogMapper;

    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    @Override
    public PageResult<AuditLog> listLogs(String operationType, String startTime, String endTime, int page, int size) {
        LambdaQueryWrapper<AuditLog> wrapper = new LambdaQueryWrapper<>();
        if (StringUtils.hasText(operationType)) {
            wrapper.eq(AuditLog::getOperationType, operationType);
        }
        if (StringUtils.hasText(startTime)) {
            wrapper.ge(AuditLog::getCreatedAt, LocalDateTime.parse(startTime, FORMATTER));
        }
        if (StringUtils.hasText(endTime)) {
            wrapper.le(AuditLog::getCreatedAt, LocalDateTime.parse(endTime, FORMATTER));
        }
        wrapper.orderByDesc(AuditLog::getCreatedAt);
        Page<AuditLog> result = auditLogMapper.selectPage(new Page<>(page, size), wrapper);
        return new PageResult<>(result.getRecords(), result.getTotal(), page, size);
    }

    @Override
    public void createLog(AuditLogCreateRequest request) {
        AuditLog log = new AuditLog();
        log.setOperator(getCurrentUsername());
        log.setOperationType(request.getModule() + ":" + request.getAction());
        log.setTargetObject(buildTargetObject(request));
        log.setDetail(request.getDescription());
        log.setIpAddress(getClientIp());
        auditLogMapper.insert(log);
    }

    private String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getName() != null) {
            return auth.getName();
        }
        return "system";
    }

    private String buildTargetObject(AuditLogCreateRequest request) {
        StringBuilder sb = new StringBuilder();
        if (StringUtils.hasText(request.getTargetType())) {
            sb.append(request.getTargetType());
        }
        if (StringUtils.hasText(request.getTargetId())) {
            if (sb.length() > 0) sb.append(":");
            sb.append(request.getTargetId());
        }
        return sb.length() > 0 ? sb.toString() : "unknown";
    }

    private String getClientIp() {
        ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attributes != null) {
            HttpServletRequest httpRequest = attributes.getRequest();
            String ip = httpRequest.getHeader("X-Forwarded-For");
            if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
                ip = httpRequest.getHeader("X-Real-IP");
            }
            if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
                ip = httpRequest.getRemoteAddr();
            }
            return ip;
        }
        return "unknown";
    }
}
