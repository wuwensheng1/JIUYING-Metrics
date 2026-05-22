package com.metric.platform.core.config.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.config.dto.ConfigDTO;
import com.metric.platform.core.config.service.ConfigService;
import com.metric.platform.infra.persistence.entity.SystemConfig;
import com.metric.platform.infra.persistence.mapper.SystemConfigMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ConfigServiceImpl implements ConfigService {

    private final SystemConfigMapper systemConfigMapper;

    private static final Map<String, String> CATEGORY_NAMES = new LinkedHashMap<>();
    static {
        CATEGORY_NAMES.put("basic", "基础配置");
        CATEGORY_NAMES.put("database", "数据库配置");
        CATEGORY_NAMES.put("server", "服务器配置");
        CATEGORY_NAMES.put("notification", "通知配置");
        CATEGORY_NAMES.put("security", "安全配置");
        CATEGORY_NAMES.put("ai", "AI平台配置");
    }

    @Override
    public List<ConfigDTO> listByCategory(String category) {
        LambdaQueryWrapper<SystemConfig> wrapper = new LambdaQueryWrapper<>();
        if (StringUtils.hasText(category)) {
            wrapper.eq(SystemConfig::getCategory, category);
        }
        wrapper.orderByAsc(SystemConfig::getSortOrder);
        List<SystemConfig> configs = systemConfigMapper.selectList(wrapper);
        return configs.stream().map(this::convertToDTO).collect(Collectors.toList());
    }

    @Override
    public List<ConfigDTO.CategoryConfigs> listAllGrouped() {
        List<SystemConfig> allConfigs = systemConfigMapper.selectList(
            new LambdaQueryWrapper<SystemConfig>().orderByAsc(SystemConfig::getSortOrder)
        );
        Map<String, List<ConfigDTO>> grouped = allConfigs.stream()
            .map(this::convertToDTO)
            .collect(Collectors.groupingBy(ConfigDTO::getCategory, LinkedHashMap::new, Collectors.toList()));

        List<ConfigDTO.CategoryConfigs> result = new ArrayList<>();
        CATEGORY_NAMES.forEach((key, name) -> {
            ConfigDTO.CategoryConfigs cc = new ConfigDTO.CategoryConfigs();
            cc.setCategory(key);
            cc.setCategoryName(name);
            cc.setConfigs(grouped.getOrDefault(key, Collections.emptyList()));
            result.add(cc);
        });
        return result;
    }

    @Override
    public ConfigDTO getByKey(String key) {
        LambdaQueryWrapper<SystemConfig> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(SystemConfig::getConfigKey, key);
        SystemConfig config = systemConfigMapper.selectOne(wrapper);
        if (config == null) throw new BusinessException(404, "配置项不存在: " + key);
        return convertToDTO(config);
    }

    @Override
    @Transactional
    public void update(String key, ConfigDTO.UpdateRequest request) {
        LambdaQueryWrapper<SystemConfig> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(SystemConfig::getConfigKey, key);
        SystemConfig config = systemConfigMapper.selectOne(wrapper);
        if (config == null) throw new BusinessException(404, "配置项不存在: " + key);
        config.setConfigValue(request.getConfigValue());
        systemConfigMapper.updateById(config);
    }

    @Override
    @Transactional
    public void batchUpdate(ConfigDTO.BatchUpdateRequest request) {
        for (ConfigDTO.ConfigItem item : request.getItems()) {
            LambdaQueryWrapper<SystemConfig> wrapper = new LambdaQueryWrapper<>();
            wrapper.eq(SystemConfig::getConfigKey, item.getConfigKey());
            SystemConfig config = systemConfigMapper.selectOne(wrapper);
            if (config != null) {
                config.setConfigValue(item.getConfigValue());
                systemConfigMapper.updateById(config);
            }
        }
    }

    @Override
    public String getValue(String key) {
        LambdaQueryWrapper<SystemConfig> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(SystemConfig::getConfigKey, key);
        SystemConfig config = systemConfigMapper.selectOne(wrapper);
        return config != null ? config.getConfigValue() : null;
    }

    private ConfigDTO convertToDTO(SystemConfig config) {
        ConfigDTO dto = new ConfigDTO();
        dto.setId(config.getId());
        dto.setConfigKey(config.getConfigKey());
        dto.setConfigValue(config.getConfigValue());
        dto.setConfigType(config.getConfigType());
        dto.setCategory(config.getCategory());
        dto.setDescription(config.getDescription());
        dto.setEncrypted(config.getEncrypted());
        dto.setSortOrder(config.getSortOrder());
        dto.setCreatedAt(config.getCreatedAt());
        dto.setUpdatedAt(config.getUpdatedAt());
        return dto;
    }
}
