package com.metric.platform.core.report.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.report.dto.ReportDTO;

public interface ReportService {
    PageResult<ReportDTO> list(int page, int size);
    ReportDTO getById(Long id);
    void create(ReportDTO.CreateRequest request);
    void update(Long id, ReportDTO.UpdateRequest request);
    void delete(Long id);
    void generate(Long id);
    void send(Long id);
}
