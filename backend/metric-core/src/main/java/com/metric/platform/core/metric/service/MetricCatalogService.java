package com.metric.platform.core.metric.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.metric.dto.MetricCatalogDTO;
import com.metric.platform.core.metric.dto.MetricCatalogStatisticsDTO;
import com.metric.platform.core.metric.dto.MetricDTO;

import java.util.List;

public interface MetricCatalogService {
    MetricCatalogDTO getCatalog();
    PageResult<MetricDTO> search(MetricCatalogDTO.SearchRequest request);
    MetricCatalogDTO.MetricProfile getProfile(Long id);
    MetricCatalogStatisticsDTO getStatistics();
    List<String> listBusinessDomains();
    List<String> listCategories();
}
