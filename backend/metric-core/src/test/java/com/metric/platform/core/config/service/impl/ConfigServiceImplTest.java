package com.metric.platform.core.config.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.config.dto.ConfigDTO;
import com.metric.platform.infra.persistence.entity.SystemConfig;
import com.metric.platform.infra.persistence.mapper.SystemConfigMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;

@ExtendWith(MockitoExtension.class)
class ConfigServiceImplTest {

    @Mock
    private SystemConfigMapper systemConfigMapper;

    @InjectMocks
    private ConfigServiceImpl configService;

    @Test
    void listByCategory_withCategory_returnsFilteredResults() {
        SystemConfig config = new SystemConfig();
        config.setId(1L);
        config.setConfigKey("app.name");
        config.setConfigValue("MetricPlatform");
        config.setCategory("basic");
        config.setSortOrder(1);

        Mockito.when(systemConfigMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(config));

        List<ConfigDTO> result = configService.listByCategory("basic");

        Assertions.assertEquals(1, result.size());
        Assertions.assertEquals("app.name", result.get(0).getConfigKey());
        Assertions.assertEquals("MetricPlatform", result.get(0).getConfigValue());
    }

    @Test
    void listByCategory_withoutCategory_returnsAllConfigs() {
        SystemConfig c1 = new SystemConfig();
        c1.setId(1L);
        c1.setConfigKey("app.name");
        c1.setCategory("basic");

        SystemConfig c2 = new SystemConfig();
        c2.setId(2L);
        c2.setConfigKey("db.host");
        c2.setCategory("database");

        Mockito.when(systemConfigMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(c1, c2));

        List<ConfigDTO> result = configService.listByCategory(null);

        Assertions.assertEquals(2, result.size());
    }

    @Test
    void listAllGrouped_success_returnsGroupedConfigs() {
        SystemConfig config = new SystemConfig();
        config.setId(1L);
        config.setConfigKey("app.name");
        config.setConfigValue("MetricPlatform");
        config.setCategory("basic");
        config.setSortOrder(1);

        Mockito.when(systemConfigMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(config));

        List<ConfigDTO.CategoryConfigs> result = configService.listAllGrouped();

        Assertions.assertFalse(result.isEmpty());
        ConfigDTO.CategoryConfigs basicCategory = result.stream()
                .filter(cc -> "basic".equals(cc.getCategory()))
                .findFirst()
                .orElse(null);
        Assertions.assertNotNull(basicCategory);
        Assertions.assertEquals("基础配置", basicCategory.getCategoryName());
        Assertions.assertEquals(1, basicCategory.getConfigs().size());
    }

    @Test
    void getByKey_success_returnsConfigDTO() {
        SystemConfig config = new SystemConfig();
        config.setId(1L);
        config.setConfigKey("app.name");
        config.setConfigValue("MetricPlatform");
        config.setCategory("basic");

        Mockito.when(systemConfigMapper.selectOne(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(config);

        ConfigDTO result = configService.getByKey("app.name");

        Assertions.assertEquals("app.name", result.getConfigKey());
        Assertions.assertEquals("MetricPlatform", result.getConfigValue());
    }

    @Test
    void getByKey_notFound_throws404() {
        Mockito.when(systemConfigMapper.selectOne(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> configService.getByKey("nonexistent"));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void update_success_updatesConfigValue() {
        SystemConfig config = new SystemConfig();
        config.setId(1L);
        config.setConfigKey("app.name");
        config.setConfigValue("OldValue");

        ConfigDTO.UpdateRequest request = new ConfigDTO.UpdateRequest();
        request.setConfigValue("NewValue");

        Mockito.when(systemConfigMapper.selectOne(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(config);
        Mockito.when(systemConfigMapper.updateById(Mockito.any(SystemConfig.class))).thenReturn(1);

        configService.update("app.name", request);

        Mockito.verify(systemConfigMapper).updateById(Mockito.any(SystemConfig.class));
    }

    @Test
    void update_notFound_throws404() {
        ConfigDTO.UpdateRequest request = new ConfigDTO.UpdateRequest();
        request.setConfigValue("NewValue");

        Mockito.when(systemConfigMapper.selectOne(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> configService.update("nonexistent", request));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void batchUpdate_success_updatesMultipleConfigs() {
        SystemConfig config1 = new SystemConfig();
        config1.setId(1L);
        config1.setConfigKey("key1");
        config1.setConfigValue("old1");

        SystemConfig config2 = new SystemConfig();
        config2.setId(2L);
        config2.setConfigKey("key2");
        config2.setConfigValue("old2");

        ConfigDTO.ConfigItem item1 = new ConfigDTO.ConfigItem();
        item1.setConfigKey("key1");
        item1.setConfigValue("new1");

        ConfigDTO.ConfigItem item2 = new ConfigDTO.ConfigItem();
        item2.setConfigKey("key2");
        item2.setConfigValue("new2");

        ConfigDTO.BatchUpdateRequest request = new ConfigDTO.BatchUpdateRequest();
        request.setItems(List.of(item1, item2));

        Mockito.when(systemConfigMapper.selectOne(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(config1, config2);
        Mockito.when(systemConfigMapper.updateById(Mockito.any(SystemConfig.class))).thenReturn(1);

        configService.batchUpdate(request);

        Mockito.verify(systemConfigMapper, Mockito.times(2)).updateById(Mockito.any(SystemConfig.class));
    }

    @Test
    void getValue_existingKey_returnsValue() {
        SystemConfig config = new SystemConfig();
        config.setConfigKey("app.name");
        config.setConfigValue("MetricPlatform");

        Mockito.when(systemConfigMapper.selectOne(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(config);

        String value = configService.getValue("app.name");

        Assertions.assertEquals("MetricPlatform", value);
    }

    @Test
    void getValue_nonExistingKey_returnsNull() {
        Mockito.when(systemConfigMapper.selectOne(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(null);

        String value = configService.getValue("nonexistent");

        Assertions.assertNull(value);
    }
}
