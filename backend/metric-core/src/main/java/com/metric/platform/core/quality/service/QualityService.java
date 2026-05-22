package com.metric.platform.core.quality.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.quality.dto.QualityDTO;
import com.metric.platform.core.quality.dto.QualityStatisticsDTO;

import java.util.List;
import java.util.Map;

public interface QualityService {
    PageResult<QualityDTO.QualityRuleDTO> listRules(QualityDTO.QueryRequest request);
    QualityDTO.QualityRuleDTO getRuleById(Long id);
    void createRule(QualityDTO.CreateRequest request);
    void updateRule(Long id, QualityDTO.UpdateRequest request);
    void deleteRule(Long id);
    PageResult<QualityDTO.QualityDetectionDTO> listDetections(QualityDTO.DetectionQueryRequest request);
    void runDetection(Long ruleId);
    int runAllEnabledDetections();
    Map<String, Object> checkCompliance(Long metricId);
    List<Map<String, Object>> checkCompliance(QualityDTO.ComplianceCheckRequest request);
    List<Map<String, Object>> getQualityTrend(Long metricId, int days);
    QualityStatisticsDTO getStatistics();
}
