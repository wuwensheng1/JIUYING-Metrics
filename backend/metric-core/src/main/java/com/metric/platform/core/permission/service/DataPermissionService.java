package com.metric.platform.core.permission.service;

import com.metric.platform.core.permission.dto.DataPermissionDTO;
import java.util.List;

public interface DataPermissionService {
    List<DataPermissionDTO> listByType(String type);
    DataPermissionDTO getById(Long id);
    void create(DataPermissionDTO.CreateRequest request);
    void update(Long id, DataPermissionDTO.UpdateRequest request);
    void delete(Long id);
}
