package com.metric.platform.core.metric.service;

import com.metric.platform.core.metric.dto.LineageDTO;
import java.util.List;

public interface LineageService {
    LineageDTO getLineage(String metricCode);
    List<LineageDTO.LineageNode> getUpstream(String metricCode);
    List<LineageDTO.LineageNode> getDownstream(String metricCode);
    LineageDTO.ImpactAnalysisResult analyzeImpact(String metricCode);
    List<LineageDTO.MetricSearchResult> searchMetrics(String keyword);
}
