package com.metric.platform.core.ai.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.ai.dto.ModelDTO;

import java.util.List;
import java.util.Map;

public interface ModelRegistryService {
    PageResult<ModelDTO> listModels(int page, int size);
    ModelDTO getById(Long id);
    void register(ModelDTO.CreateRequest request);
    void update(Long id, ModelDTO.UpdateRequest request);
    void delete(Long id);
    void bindMetric(Long modelId, Long metricId, String bindingType);
    void unbindMetric(Long modelId, Long metricId);
    List<Map<String, Object>> getMetricBindings(Long modelId);
}
