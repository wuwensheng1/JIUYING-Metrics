package com.metric.platform.core.datasource.service;

import com.metric.platform.core.datasource.dto.DataSourceDTO;
import java.util.List;
import java.util.Map;

public interface DynamicDataSourceService {

    List<Map<String, Object>> query(String dataSourceCode, String sql);

    boolean testConnection(DataSourceDTO.CreateRequest request);

    List<Map<String, Object>> listDataSources();

    void registerDataSource(DataSourceDTO.CreateRequest request);

    void removeDataSource(String code);

    Map<String, Object> getDataSourceStatus(String code);
}
