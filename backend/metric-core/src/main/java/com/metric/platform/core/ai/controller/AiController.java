package com.metric.platform.core.ai.controller;

import com.metric.platform.common.result.Result;
import com.metric.platform.core.ai.dto.AiDTO;
import com.metric.platform.core.ai.service.AiService;
import com.metric.platform.core.security.annotation.RequirePermission;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@Tag(name = "AI智能分析")
@RestController
@RequestMapping("/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiService aiService;

    @RequirePermission("metric:read")
    @Operation(summary = "自然语言转SQL(智能问数)")
    @PostMapping("/nl2sql")
    public Result<AiDTO.Nl2SqlResponse> nl2Sql(@Valid @RequestBody AiDTO.Nl2SqlRequest request) {
        return Result.success(aiService.nl2Sql(request));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "执行查询")
    @PostMapping("/execute")
    public Result<AiDTO.ExecuteResponse> executeQuery(@RequestBody AiDTO.ExecuteRequest request) {
        return Result.success(aiService.executeQuery(request));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "创建对话会话")
    @PostMapping("/chat-session")
    public Result<AiDTO.ChatSessionResponse> createChatSession(@Valid @RequestBody AiDTO.ChatSessionRequest request) {
        return Result.success(aiService.createChatSession(request));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "根因分析")
    @PostMapping("/root-cause")
    public Result<AiDTO.RootCauseResponse> rootCauseAnalysis(@Valid @RequestBody AiDTO.RootCauseRequest request) {
        return Result.success(aiService.rootCauseAnalysis(request));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "输入补全建议")
    @PostMapping("/suggest")
    public Result<AiDTO.SuggestResponse> suggest(@RequestBody java.util.Map<String, String> request) {
        return Result.success(aiService.suggest(request.get("question")));
    }

    @RequirePermission("metric:read")
    @Operation(summary = "获取Agent列表")
    @GetMapping("/agent/list")
    public Result<AiDTO.AgentListResponse> listAgents() {
        return Result.success(aiService.listAgents());
    }
}
