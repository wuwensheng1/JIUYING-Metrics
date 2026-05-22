package com.metric.platform.core.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.system.dto.AuditLogCreateRequest;
import com.metric.platform.infra.persistence.entity.AuditLog;
import com.metric.platform.infra.persistence.mapper.AuditLogMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class AuditServiceImplTest {

    @Mock
    private AuditLogMapper auditLogMapper;

    @InjectMocks
    private AuditServiceImpl auditService;

    @Test
    void listLogs_returnsPageResult() {
        AuditLog log1 = new AuditLog();
        log1.setId(1L);
        log1.setOperator("admin");
        log1.setOperationType("metric:create");

        AuditLog log2 = new AuditLog();
        log2.setId(2L);
        log2.setOperator("user1");
        log2.setOperationType("metric:update");

        Page<AuditLog> page = new Page<>(1, 20);
        page.setRecords(List.of(log1, log2));
        page.setTotal(2);

        Mockito.when(auditLogMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);

        PageResult<AuditLog> result = auditService.listLogs(null, null, null, 1, 20);

        Assertions.assertEquals(2, result.getTotal());
        Assertions.assertEquals(2, result.getRecords().size());
        Assertions.assertEquals("admin", result.getRecords().get(0).getOperator());
    }

    @Test
    void createLog_success_insertsAuditLog() {
        AuditLogCreateRequest request = new AuditLogCreateRequest();
        request.setModule("metric");
        request.setAction("create");
        request.setDescription("创建指标");
        request.setTargetType("metric");
        request.setTargetId("1");

        Mockito.when(auditLogMapper.insert(Mockito.any(AuditLog.class))).thenReturn(1);

        auditService.createLog(request);

        Mockito.verify(auditLogMapper).insert(Mockito.any(AuditLog.class));
    }

    @Test
    void listLogs_withOperationType_filtersResults() {
        AuditLog log = new AuditLog();
        log.setId(1L);
        log.setOperationType("metric:create");

        Page<AuditLog> page = new Page<>(1, 20);
        page.setRecords(List.of(log));
        page.setTotal(1);

        Mockito.when(auditLogMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);

        PageResult<AuditLog> result = auditService.listLogs("metric:create", null, null, 1, 20);

        Assertions.assertEquals(1, result.getTotal());
        Assertions.assertEquals("metric:create", result.getRecords().get(0).getOperationType());
    }
}
