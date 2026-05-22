package com.metric.platform.core.datasource.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.datasource.dto.DataSourceDTO;

import java.util.List;

public interface DataSourceService {
    PageResult<DataSourceDTO> list(int page, int size, String keyword);
    List<DataSourceDTO> listAll();
    DataSourceDTO getById(Long id);
    void create(DataSourceDTO.CreateRequest request);
    void update(Long id, DataSourceDTO.UpdateRequest request);
    void delete(Long id);
    DataSourceDTO.TestResult testConnection(Long id);
}
