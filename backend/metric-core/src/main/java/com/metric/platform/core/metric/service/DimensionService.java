package com.metric.platform.core.metric.service;

import com.metric.platform.core.metric.dto.DimensionDTO;
import java.util.List;

public interface DimensionService {
    List<DimensionDTO> listTree();
    List<DimensionDTO> listAll();
    DimensionDTO getById(Long id);
    void create(DimensionDTO.CreateRequest request);
    void update(Long id, DimensionDTO.UpdateRequest request);
    void delete(Long id);
}
