package com.metric.platform.core.standard.service;

import com.metric.platform.core.standard.dto.StandardDTO;
import java.util.List;

public interface StandardService {
    List<StandardDTO> listByType(String type);
    StandardDTO getById(Long id);
    void create(StandardDTO.CreateRequest request);
    void update(Long id, StandardDTO.UpdateRequest request);
    void delete(Long id);
}
