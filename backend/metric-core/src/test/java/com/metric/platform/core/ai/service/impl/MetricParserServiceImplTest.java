package com.metric.platform.core.ai.service.impl;

import com.metric.platform.core.ai.dto.AiDTO;
import com.metric.platform.core.ai.service.SchemaMapperService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class MetricParserServiceImplTest {

    @Mock
    private SchemaMapperService schemaMapperService;

    private MetricParserServiceImpl metricParserService;

    @BeforeEach
    void setUp() {
        metricParserService = new MetricParserServiceImpl(null, schemaMapperService);
    }

    @Test
    void canParse_withMomPattern_returnsTrue() {
        boolean result = metricParserService.canParse("销售额的环比变化");
        Assertions.assertTrue(result);
    }

    @Test
    void canParse_withYoyPattern_returnsTrue() {
        boolean result = metricParserService.canParse("产量的同比变化");
        Assertions.assertTrue(result);
    }

    @Test
    void canParse_withTrendPattern_returnsTrue() {
        boolean result = metricParserService.canParse("能耗的趋势");
        Assertions.assertTrue(result);
    }

    @Test
    void canParse_withUnmatchedQuestion_returnsFalse() {
        boolean result = metricParserService.canParse("今天天气怎么样");
        Assertions.assertFalse(result);
    }

    @Test
    void getSupportedPatterns_returnsNonEmptyList() {
        List<String> patterns = metricParserService.getSupportedPatterns();
        Assertions.assertFalse(patterns.isEmpty());
        Assertions.assertTrue(patterns.stream().anyMatch(p -> p.contains("环比")));
    }

    @Test
    void parseAndQuery_withUnmatchedQuestion_returnsUnmatchedResponse() {
        AiDTO.Nl2SqlResponse result = metricParserService.parseAndQuery("今天天气怎么样");
        Assertions.assertEquals("UNMATCHED", result.getQueryState());
    }
}
