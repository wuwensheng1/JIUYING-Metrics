package com.metric.platform.core.alert.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.alert.dto.AlertDTO;
import com.metric.platform.core.alert.dto.AlertStatisticsDTO;

import java.util.List;

public interface AlertService {
    PageResult<AlertDTO.AlertRuleDTO> listRules(int page, int size);
    void createRule(AlertDTO.CreateRequest request);
    void updateRule(Long id, AlertDTO.UpdateRequest request);
    void deleteRule(Long id);
    PageResult<AlertDTO.AlertHistoryDTO> listHistory(AlertDTO.HistoryQueryRequest request);
    void handleAlert(Long id, AlertDTO.HandleRequest request);
    void batchHandleAlerts(List<Long> alertIds, AlertDTO.BatchHandleRequest request);
    int checkAlerts();
    int processAlertEscalation();
    void processEscalation(AlertDTO.EscalationProcessRequest request);
    AlertStatisticsDTO getAlertStatistics();
    List<AlertDTO.AlertHistoryDTO> listRecentAlerts(int limit);
}
