package com.metric.platform.core.config.service;

import com.metric.platform.core.config.dto.ConfigDTO;
import java.util.List;

public interface ConfigService {
    List<ConfigDTO> listByCategory(String category);
    List<ConfigDTO.CategoryConfigs> listAllGrouped();
    ConfigDTO getByKey(String key);
    void update(String key, ConfigDTO.UpdateRequest request);
    void batchUpdate(ConfigDTO.BatchUpdateRequest request);
    String getValue(String key);
}
