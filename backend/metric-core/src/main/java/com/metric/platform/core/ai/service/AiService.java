package com.metric.platform.core.ai.service;

import com.metric.platform.core.ai.dto.AiDTO;

public interface AiService {
    AiDTO.Nl2SqlResponse nl2Sql(AiDTO.Nl2SqlRequest request);
    AiDTO.ExecuteResponse executeQuery(AiDTO.ExecuteRequest request);
    AiDTO.ChatSessionResponse createChatSession(AiDTO.ChatSessionRequest request);
    AiDTO.RootCauseResponse rootCauseAnalysis(AiDTO.RootCauseRequest request);
    AiDTO.SuggestResponse suggest(String question);
    AiDTO.AgentListResponse listAgents();
}
