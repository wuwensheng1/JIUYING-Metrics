package com.metric.platform.core.system.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.system.dto.AuditLogCreateRequest;
import com.metric.platform.infra.persistence.entity.AuditLog;

public interface AuditService {
    PageResult<AuditLog> listLogs(String operationType, String startTime, String endTime, int page, int size);
    void createLog(AuditLogCreateRequest request);
}
