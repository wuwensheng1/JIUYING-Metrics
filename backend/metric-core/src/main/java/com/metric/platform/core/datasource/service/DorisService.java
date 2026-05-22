package com.metric.platform.core.datasource.service;

import com.metric.platform.core.datasource.dto.DorisDTO;
import java.util.List;
import java.util.Map;

public interface DorisService {
    DorisDTO.TableInfo getTableInfo(Long dataSourceId, String tableName);
    List<DorisDTO.TableInfo> listTables(Long dataSourceId);
    void createMetricTable(Long dataSourceId, DorisDTO.CreateTableRequest request);
    int streamLoad(Long dataSourceId, String tableName, String csvData, String columns);
    DorisDTO.QueryStats getQueryStats(Long dataSourceId);
    List<Map<String, Object>> queryWithPartitionPruning(Long dataSourceId, String sql, List<Object> params);
}
