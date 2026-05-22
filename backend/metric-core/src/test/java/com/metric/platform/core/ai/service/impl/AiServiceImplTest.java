package com.metric.platform.core.ai.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.core.ai.dto.AiDTO;
import com.metric.platform.core.ai.service.SuperSonicProxyService;
import com.metric.platform.core.config.service.ConfigService;
import com.metric.platform.infra.persistence.entity.MetricDefinition;
import com.metric.platform.infra.persistence.mapper.MetricDefinitionMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;

@ExtendWith(MockitoExtension.class)
class AiServiceImplTest {

    @Mock
    private ConfigService configService;

    @Mock
    private MetricDefinitionMapper metricDefinitionMapper;

    @Mock
    private SuperSonicProxyService superSonicProxy;

    private AiServiceImpl aiService;

    @BeforeEach
    void setUp() {
        aiService = new AiServiceImpl(configService, metricDefinitionMapper, new ObjectMapper(), superSonicProxy);
    }

    @Test
    void nl2Sql_whenSuperSonicDisabled_returnsMockResponse() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(false);

        AiDTO.Nl2SqlRequest request = new AiDTO.Nl2SqlRequest();
        request.setQuestion("销售额是多少");

        AiDTO.Nl2SqlResponse result = aiService.nl2Sql(request);

        Assertions.assertNotNull(result);
        Assertions.assertEquals("销售额是多少", result.getIntent());
    }

    @Test
    void executeQuery_whenSuperSonicDisabled_returnsMockResponse() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(false);

        AiDTO.ExecuteRequest request = new AiDTO.ExecuteRequest();
        request.setQueryId(1L);
        request.setParseId(1L);

        AiDTO.ExecuteResponse result = aiService.executeQuery(request);

        Assertions.assertNotNull(result);
        Assertions.assertEquals("COMPLETED", result.getQueryState());
    }

    @Test
    void createChatSession_whenSuperSonicDisabled_returnsMockSession() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(false);

        AiDTO.ChatSessionRequest request = new AiDTO.ChatSessionRequest();
        request.setName("测试会话");

        AiDTO.ChatSessionResponse result = aiService.createChatSession(request);

        Assertions.assertNotNull(result);
        Assertions.assertEquals("测试会话", result.getName());
    }

    @Test
    void rootCauseAnalysis_whenNoApiKey_returnsMockResponse() {
        Mockito.when(configService.getValue("ai_api_key")).thenReturn(null);

        AiDTO.RootCauseRequest request = new AiDTO.RootCauseRequest();
        request.setMetricName("销售额");

        AiDTO.RootCauseResponse result = aiService.rootCauseAnalysis(request);

        Assertions.assertNotNull(result);
        Assertions.assertNotNull(result.getSummary());
        Assertions.assertFalse(result.getFactors().isEmpty());
    }

    @Test
    void suggest_returnsSuggestions() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(false);
        Mockito.when(metricDefinitionMapper.selectList(Mockito.any()))
                .thenReturn(Collections.emptyList());

        AiDTO.SuggestResponse result = aiService.suggest("产量");

        Assertions.assertNotNull(result);
        Assertions.assertFalse(result.getSuggestions().isEmpty());
    }

    @Test
    void listAgents_whenSuperSonicDisabled_returnsDefaultAgent() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(false);
        Mockito.when(superSonicProxy.getAgentId()).thenReturn(1L);

        AiDTO.AgentListResponse result = aiService.listAgents();

        Assertions.assertNotNull(result);
        Assertions.assertEquals(1, result.getAgents().size());
        Assertions.assertEquals("指标分析助手", result.getAgents().get(0).getName());
    }
}
