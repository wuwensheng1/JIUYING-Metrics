package com.metric.platform.core.ai.service;

import com.metric.platform.core.ai.dto.AiDTO;
import java.util.List;
import java.util.Map;

public interface MetricParserService {

    AiDTO.Nl2SqlResponse parseAndQuery(String question);

    boolean canParse(String question);

    List<String> getSupportedPatterns();
}
