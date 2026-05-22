package com.metric.platform.core.ai.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.ai.dto.AiDTO;
import com.metric.platform.core.ai.service.MetricParserService;
import com.metric.platform.core.security.annotation.AuditLog;
import com.metric.platform.core.security.annotation.RequirePermission;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "指标语义解析")
@RestController
@RequestMapping("/metric-parser")
@RequiredArgsConstructor
public class MetricParserController {

    private final MetricParserService metricParserService;

    @RequirePermission("metric:write")
    @AuditLog(action = "parse", module = "metric_parser")
    @Operation(summary = "解析并查询指标问题")
    @PostMapping("/parse")
    public Result<AiDTO.Nl2SqlResponse> parseAndQuery(@Valid @RequestBody Map<String, String> request) {
        String question = request.get("question");
        if (!metricParserService.canParse(question)) {
            return Result.success(null);
        }
        return Result.success(metricParserService.parseAndQuery(question));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "检查是否可解析")
    @GetMapping("/can-parse")
    public Result<Boolean> canParse(@RequestParam String question) {
        return Result.success(metricParserService.canParse(question));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "获取支持的解析模式")
    @GetMapping("/patterns")
    public Result<List<String>> getPatterns() {
        return Result.success(metricParserService.getSupportedPatterns());
    }
}
