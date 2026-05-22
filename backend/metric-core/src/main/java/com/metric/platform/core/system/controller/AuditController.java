package com.metric.platform.core.system.controller;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.common.result.Result;
import com.metric.platform.core.system.dto.AuditLogCreateRequest;
import com.metric.platform.core.system.service.AuditService;
import com.metric.platform.infra.persistence.entity.AuditLog;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@Tag(name = "审计日志")
@RestController
@RequestMapping("/audit")
@RequiredArgsConstructor
public class AuditController {

    private final AuditService auditService;

    @Operation(summary = "查询审计日志")
    @GetMapping("/logs")
    public Result<PageResult<AuditLog>> listLogs(
            @RequestParam(required = false) String operationType,
            @RequestParam(required = false) String startTime,
            @RequestParam(required = false) String endTime,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return Result.success(auditService.listLogs(operationType, startTime, endTime, page, size));
    }

    @Operation(summary = "创建审计日志")
    @PostMapping("/logs")
    public Result<Void> createLog(@Valid @RequestBody AuditLogCreateRequest request) {
        auditService.createLog(request);
        return Result.success();
    }
}
