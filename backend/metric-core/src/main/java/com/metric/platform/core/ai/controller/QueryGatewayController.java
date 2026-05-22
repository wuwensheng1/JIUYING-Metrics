package com.metric.platform.core.ai.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.ai.diagnosis.RootCauseStrategy;
import com.metric.platform.core.ai.dto.AiDTO;
import com.metric.platform.core.ai.service.QueryGatewayService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import jakarta.validation.Valid;

@Tag(name = "查询网关")
@RestController
@RequestMapping("/query")
@RequiredArgsConstructor
public class QueryGatewayController {

    private final QueryGatewayService queryGatewayService;
    private final RootCauseStrategy rootCauseStrategy;

    @RequirePermission("metric:write")
    @AuditLog(action = "ask", module = "query_gateway")
    @Operation(summary = "统一查询入口")
    @PostMapping("/ask")
    public Result<AiDTO.Nl2SqlResponse> ask(@Valid @RequestBody AiDTO.Nl2SqlRequest request) {
        return Result.success(queryGatewayService.query(
                request.getQuestion(),
                request.getChatId(),
                request.getAgentId(),
                request.getDataSourceId()
        ));
    }

    @RequirePermission("metric:write")
    @AuditLog(action = "diagnosisFeedback", module = "query_gateway")
    @Operation(summary = "诊断反馈")
    @PostMapping("/diagnosis/feedback")
    public Result<AiDTO.DiagnosisFeedbackResponse> diagnosisFeedback(
            @Valid @RequestBody AiDTO.DiagnosisFeedbackRequest request) {
        boolean success = rootCauseStrategy.submitFeedback(
                request.getRecordId(), request.isHelpful(), request.getComment());
        AiDTO.DiagnosisFeedbackResponse resp = new AiDTO.DiagnosisFeedbackResponse();
        resp.setSuccess(success);
        resp.setMessage(success ? "反馈已记录" : "反馈提交失败");
        return Result.success(resp);
    }

    @RequirePermission("metric:read")
    @Operation(summary = "指标数据查询")
    @GetMapping("/metric-data")
    public Result<List<Map<String, Object>>> queryMetricData(
            @RequestParam String metricCode,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) String groupBy) {
        return Result.success(queryGatewayService.queryMetricData(metricCode, startDate, endDate, groupBy));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "指标对标查询")
    @GetMapping("/metric-comparison")
    public Result<List<Map<String, Object>>> queryMetricComparison(
            @RequestParam String metricCode,
            @RequestParam String dimension,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return Result.success(queryGatewayService.queryMetricComparison(metricCode, dimension, startDate, endDate));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "指标趋势查询")
    @GetMapping("/metric-trend")
    public Result<List<Map<String, Object>>> queryMetricTrend(
            @RequestParam String metricCode,
            @RequestParam(defaultValue = "12") String months) {
        return Result.success(queryGatewayService.queryMetricTrend(metricCode, months));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "检查SuperSonic可用性")
    @GetMapping("/health")
    public Result<Map<String, Object>> health() {
        return Result.success(Map.of(
                "superSonicAvailable", queryGatewayService.isSuperSonicAvailable()
        ));
    }
}
