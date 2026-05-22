package com.metric.platform.core.model.service;

import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.model.dto.ModelDTO;

public interface ModelService {
    PageResult<ModelDTO> listModels(String status, int page, int size);
    ModelDTO getById(Long id);
    void create(ModelDTO.CreateRequest request);
    void update(Long id, ModelDTO.UpdateRequest request);
    void delete(Long id);
}
