package com.metric.platform.core.ai.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.ai.dto.ModelDTO;
import com.metric.platform.infra.persistence.entity.ModelRegistry;
import com.metric.platform.infra.persistence.mapper.ModelRegistryMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class ModelRegistryServiceImplTest {

    @Mock
    private ModelRegistryMapper modelRegistryMapper;

    private ObjectMapper objectMapper;

    private ModelRegistryServiceImpl modelRegistryService;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        modelRegistryService = new ModelRegistryServiceImpl(modelRegistryMapper, objectMapper);
    }

    @Test
    void listModels_success_returnsPageResult() {
        ModelRegistry entity = new ModelRegistry();
        entity.setId(1L);
        entity.setModelName("test_model");
        entity.setModelType("classification");
        entity.setVersion("1.0");
        entity.setStatus("developing");

        Page<ModelRegistry> page = new Page<>(1, 20);
        page.setRecords(List.of(entity));
        page.setTotal(1);

        Mockito.when(modelRegistryMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);

        PageResult<ModelDTO> result = modelRegistryService.listModels(1, 20);

        Assertions.assertEquals(1, result.getTotal());
        Assertions.assertEquals(1, result.getRecords().size());
        Assertions.assertEquals("test_model", result.getRecords().get(0).getModelName());
    }

    @Test
    void getById_success_returnsModelDTO() {
        ModelRegistry entity = new ModelRegistry();
        entity.setId(1L);
        entity.setModelName("test_model");
        entity.setModelType("classification");
        entity.setVersion("1.0");
        entity.setStatus("active");
        entity.setMetricBindings("[]");

        Mockito.when(modelRegistryMapper.selectById(1L)).thenReturn(entity);

        ModelDTO result = modelRegistryService.getById(1L);

        Assertions.assertEquals(1L, result.getId());
        Assertions.assertEquals("test_model", result.getModelName());
    }

    @Test
    void getById_notFound_throws404() {
        Mockito.when(modelRegistryMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> modelRegistryService.getById(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void register_success_insertsModel() {
        ModelDTO.CreateRequest request = new ModelDTO.CreateRequest();
        request.setModelName("new_model");
        request.setModelType("regression");
        request.setVersion("2.0");
        request.setCreator("admin");

        Mockito.when(modelRegistryMapper.insert(Mockito.any(ModelRegistry.class))).thenReturn(1);

        modelRegistryService.register(request);

        Mockito.verify(modelRegistryMapper).insert(Mockito.any(ModelRegistry.class));
    }

    @Test
    void update_success_updatesModel() {
        ModelRegistry entity = new ModelRegistry();
        entity.setId(1L);
        entity.setModelName("old_name");
        entity.setModelType("classification");

        ModelDTO.UpdateRequest request = new ModelDTO.UpdateRequest();
        request.setModelName("updated_name");
        request.setStatus("active");

        Mockito.when(modelRegistryMapper.selectById(1L)).thenReturn(entity);
        Mockito.when(modelRegistryMapper.updateById(Mockito.any(ModelRegistry.class))).thenReturn(1);

        modelRegistryService.update(1L, request);

        Mockito.verify(modelRegistryMapper).updateById(Mockito.any(ModelRegistry.class));
    }

    @Test
    void delete_success_deletesModel() {
        ModelRegistry entity = new ModelRegistry();
        entity.setId(1L);
        entity.setModelName("to_delete");

        Mockito.when(modelRegistryMapper.selectById(1L)).thenReturn(entity);
        Mockito.when(modelRegistryMapper.deleteById(1L)).thenReturn(1);

        modelRegistryService.delete(1L);

        Mockito.verify(modelRegistryMapper).deleteById(1L);
    }

    @Test
    void delete_notFound_throws404() {
        Mockito.when(modelRegistryMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> modelRegistryService.delete(999L));
        Assertions.assertEquals(404, exception.getCode());
    }
}
