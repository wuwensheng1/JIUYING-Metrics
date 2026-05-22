package com.metric.platform.core.dashboard.service;

import com.metric.platform.core.dashboard.dto.DashboardDTO;
import java.util.List;

public interface DashboardService {
    List<DashboardDTO> listByUser(Long userId);
    DashboardDTO getById(Long id);
    Long create(DashboardDTO.DashboardRequest request);
    void updateLayout(Long id, String layout);
    void updateCards(Long id, String cards);
    void delete(Long id);
}
