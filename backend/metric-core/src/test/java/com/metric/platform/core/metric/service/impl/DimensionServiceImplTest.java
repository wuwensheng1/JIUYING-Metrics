package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.metric.dto.DimensionDTO;
import com.metric.platform.infra.persistence.entity.MetricDimension;
import com.metric.platform.infra.persistence.mapper.MetricDimensionMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class DimensionServiceImplTest {

    @Mock
    private MetricDimensionMapper dimensionMapper;

    @InjectMocks
    private DimensionServiceImpl dimensionService;

    @Test
    void listAll_returnsDimensionDTOs() {
        MetricDimension dim = new MetricDimension();
        dim.setId(1L);
        dim.setDimensionCode("region");
        dim.setDimensionName("区域");
        dim.setDescription("区域维度");
        dim.setParentId(0L);
        dim.setSortOrder(1);

        Mockito.when(dimensionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(dim));

        List<DimensionDTO> result = dimensionService.listAll();

        Assertions.assertEquals(1, result.size());
        Assertions.assertEquals("region", result.get(0).getDimensionCode());
        Assertions.assertEquals("区域", result.get(0).getDimensionName());
    }

    @Test
    void listTree_buildsTreeStructure() {
        MetricDimension parent = new MetricDimension();
        parent.setId(1L);
        parent.setDimensionCode("region");
        parent.setDimensionName("区域");
        parent.setParentId(0L);
        parent.setSortOrder(1);

        MetricDimension child = new MetricDimension();
        child.setId(2L);
        child.setDimensionCode("city");
        child.setDimensionName("城市");
        child.setParentId(1L);
        child.setSortOrder(2);

        Mockito.when(dimensionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(parent, child));

        List<DimensionDTO> result = dimensionService.listTree();

        Assertions.assertEquals(1, result.size());
        Assertions.assertEquals("region", result.get(0).getDimensionCode());
        Assertions.assertNotNull(result.get(0).getChildren());
        Assertions.assertEquals(1, result.get(0).getChildren().size());
        Assertions.assertEquals("city", result.get(0).getChildren().get(0).getDimensionCode());
    }

    @Test
    void getById_success_returnsDimensionDTO() {
        MetricDimension dim = new MetricDimension();
        dim.setId(1L);
        dim.setDimensionCode("region");
        dim.setDimensionName("区域");

        Mockito.when(dimensionMapper.selectById(1L)).thenReturn(dim);

        DimensionDTO result = dimensionService.getById(1L);

        Assertions.assertEquals(1L, result.getId());
        Assertions.assertEquals("region", result.getDimensionCode());
    }

    @Test
    void getById_notFound_throws404() {
        Mockito.when(dimensionMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> dimensionService.getById(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void create_success_insertsDimension() {
        DimensionDTO.CreateRequest request = new DimensionDTO.CreateRequest();
        request.setDimensionCode("new_dim");
        request.setDimensionName("新维度");

        Mockito.when(dimensionMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(0L);
        Mockito.when(dimensionMapper.insert(Mockito.any(MetricDimension.class))).thenReturn(1);

        dimensionService.create(request);

        Mockito.verify(dimensionMapper).insert(Mockito.any(MetricDimension.class));
    }

    @Test
    void create_duplicateCode_throwsBusinessException() {
        DimensionDTO.CreateRequest request = new DimensionDTO.CreateRequest();
        request.setDimensionCode("existing_code");
        request.setDimensionName("已存在维度");

        Mockito.when(dimensionMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(1L);

        Assertions.assertThrows(BusinessException.class, () -> dimensionService.create(request));
    }

    @Test
    void delete_success_deletesDimension() {
        Mockito.when(dimensionMapper.deleteById(1L)).thenReturn(1);

        dimensionService.delete(1L);

        Mockito.verify(dimensionMapper).deleteById(1L);
    }
}
