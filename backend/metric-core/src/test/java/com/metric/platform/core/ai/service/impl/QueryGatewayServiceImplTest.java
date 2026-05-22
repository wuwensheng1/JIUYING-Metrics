package com.metric.platform.core.ai.service.impl;

import com.metric.platform.core.ai.diagnosis.RootCauseStrategy;
import com.metric.platform.core.ai.service.SuperSonicProxyService;
import com.metric.platform.core.ai.service.MetricParserService;
import com.metric.platform.core.ai.service.SchemaMapperService;
import com.metric.platform.core.ai.dto.AiDTO;
import com.metric.platform.core.datasource.service.DynamicDataSourceService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;

@ExtendWith(MockitoExtension.class)
class QueryGatewayServiceImplTest {

    @Mock
    private SuperSonicProxyService superSonicProxy;

    @Mock
    private SchemaMapperService schemaMapperService;

    @Mock
    private MetricParserService metricParserService;

    @Mock
    private DynamicDataSourceService dynamicDataSourceService;

    private RootCauseStrategy rootCauseStrategy;

    private QueryGatewayServiceImpl queryGatewayService;

    @BeforeEach
    void setUp() {
        rootCauseStrategy = new RootCauseStrategy(null, null, null, null, null, null);
        queryGatewayService = new QueryGatewayServiceImpl(
                superSonicProxy, null, schemaMapperService, metricParserService,
                dynamicDataSourceService, rootCauseStrategy);
    }

    @Test
    void isSuperSonicAvailable_whenEnabled_returnsTrue() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(true);

        boolean result = queryGatewayService.isSuperSonicAvailable();

        Assertions.assertTrue(result);
    }

    @Test
    void isSuperSonicAvailable_whenDisabled_returnsFalse() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(false);

        boolean result = queryGatewayService.isSuperSonicAvailable();

        Assertions.assertFalse(result);
    }

    @Test
    void query_whenMetricParserHandles_returnsResult() {
        Mockito.when(schemaMapperService.rewriteQuery("产量环比")).thenReturn("产量环比");
        Mockito.when(metricParserService.canParse("产量环比")).thenReturn(true);

        AiDTO.Nl2SqlResponse parsed = new AiDTO.Nl2SqlResponse();
        parsed.setQueryState("SUCCESS");
        parsed.setResult(List.of(Map.of("metric_value", 100)));
        Mockito.when(metricParserService.parseAndQuery("产量环比")).thenReturn(parsed);

        AiDTO.Nl2SqlResponse result = queryGatewayService.query("产量环比", null, null);

        Assertions.assertEquals("SUCCESS", result.getQueryState());
    }

    @Test
    void query_whenAllServicesFail_returnsFallback() {
        Mockito.when(schemaMapperService.rewriteQuery("随机问题")).thenReturn("随机问题");
        Mockito.when(metricParserService.canParse("随机问题")).thenReturn(false);
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(false);
        Mockito.when(dynamicDataSourceService.listDataSources()).thenReturn(List.of());

        AiDTO.Nl2SqlResponse result = queryGatewayService.query("随机问题", null, null);

        Assertions.assertEquals("FALLBACK", result.getQueryState());
    }
}
