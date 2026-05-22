package com.metric.platform.core.model.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.model.dto.ModelDTO;
import com.metric.platform.infra.persistence.entity.AiModel;
import com.metric.platform.infra.persistence.mapper.AiModelMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class ModelServiceImplTest {

    @Mock
    private AiModelMapper aiModelMapper;

    @InjectMocks
    private ModelServiceImpl modelService;

    @Test
    void listModels_withStatus_returnsFilteredResults() {
        AiModel model = new AiModel();
        model.setId(1L);
        model.setName("test_model");
        model.setModelType("classification");
        model.setVersion("1.0");
        model.setStatus("active");

        Page<AiModel> page = new Page<>(1, 20);
        page.setRecords(List.of(model));
        page.setTotal(1);

        Mockito.when(aiModelMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);

        PageResult<ModelDTO> result = modelService.listModels("active", 1, 20);

        Assertions.assertEquals(1, result.getTotal());
        Assertions.assertEquals("test_model", result.getRecords().get(0).getName());
    }

    @Test
    void listModels_withoutStatus_returnsAllResults() {
        AiModel model1 = new AiModel();
        model1.setId(1L);
        model1.setName("model1");
        model1.setStatus("active");

        AiModel model2 = new AiModel();
        model2.setId(2L);
        model2.setName("model2");
        model2.setStatus("draft");

        Page<AiModel> page = new Page<>(1, 20);
        page.setRecords(List.of(model1, model2));
        page.setTotal(2);

        Mockito.when(aiModelMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);

        PageResult<ModelDTO> result = modelService.listModels(null, 1, 20);

        Assertions.assertEquals(2, result.getTotal());
    }

    @Test
    void getById_success_returnsModelDTO() {
        AiModel model = new AiModel();
        model.setId(1L);
        model.setName("test_model");
        model.setModelType("regression");
        model.setVersion("2.0");
        model.setStatus("active");

        Mockito.when(aiModelMapper.selectById(1L)).thenReturn(model);

        ModelDTO result = modelService.getById(1L);

        Assertions.assertEquals(1L, result.getId());
        Assertions.assertEquals("test_model", result.getName());
        Assertions.assertEquals("regression", result.getModelType());
    }

    @Test
    void getById_notFound_throws404() {
        Mockito.when(aiModelMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> modelService.getById(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void create_success_insertsModel() {
        ModelDTO.CreateRequest request = new ModelDTO.CreateRequest();
        request.setName("new_model");
        request.setModelType("classification");
        request.setVersion("1.0");
        request.setDescription("test description");

        Mockito.when(aiModelMapper.insert(Mockito.any(AiModel.class))).thenReturn(1);

        modelService.create(request);

        Mockito.verify(aiModelMapper).insert(Mockito.any(AiModel.class));
    }

    @Test
    void delete_success_softDeletesModel() {
        AiModel model = new AiModel();
        model.setId(1L);
        model.setName("to_delete");
        model.setStatus("draft");

        Mockito.when(aiModelMapper.selectById(1L)).thenReturn(model);
        Mockito.when(aiModelMapper.updateById(Mockito.any(AiModel.class))).thenReturn(1);

        modelService.delete(1L);

        Mockito.verify(aiModelMapper).updateById(Mockito.any(AiModel.class));
    }

    @Test
    void delete_notFound_throws404() {
        Mockito.when(aiModelMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> modelService.delete(999L));
        Assertions.assertEquals(404, exception.getCode());
    }
}
