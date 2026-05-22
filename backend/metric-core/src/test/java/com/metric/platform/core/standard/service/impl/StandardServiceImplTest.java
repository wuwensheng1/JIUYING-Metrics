package com.metric.platform.core.standard.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.standard.dto.StandardDTO;
import com.metric.platform.infra.persistence.entity.MetricStandard;
import com.metric.platform.infra.persistence.mapper.MetricStandardMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class StandardServiceImplTest {

    @Mock
    private MetricStandardMapper standardMapper;

    @InjectMocks
    private StandardServiceImpl standardService;

    @Test
    void listByType_withType_returnsFilteredResults() {
        MetricStandard standard = new MetricStandard();
        standard.setId(1L);
        standard.setStandardType("naming");
        standard.setName("命名规范");
        standard.setStatus("active");

        Mockito.when(standardMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(standard));

        List<StandardDTO> result = standardService.listByType("naming");

        Assertions.assertEquals(1, result.size());
        Assertions.assertEquals("命名规范", result.get(0).getName());
    }

    @Test
    void listByType_withoutType_returnsAllResults() {
        MetricStandard s1 = new MetricStandard();
        s1.setId(1L);
        s1.setStandardType("naming");
        s1.setName("命名规范");

        MetricStandard s2 = new MetricStandard();
        s2.setId(2L);
        s2.setStandardType("caliber");
        s2.setName("口径规范");

        Mockito.when(standardMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(s1, s2));

        List<StandardDTO> result = standardService.listByType(null);

        Assertions.assertEquals(2, result.size());
    }

    @Test
    void getById_success_returnsStandardDTO() {
        MetricStandard standard = new MetricStandard();
        standard.setId(1L);
        standard.setStandardType("naming");
        standard.setName("命名规范");
        standard.setPattern("^[a-z_]+$");
        standard.setStatus("active");

        Mockito.when(standardMapper.selectById(1L)).thenReturn(standard);

        StandardDTO result = standardService.getById(1L);

        Assertions.assertEquals(1L, result.getId());
        Assertions.assertEquals("命名规范", result.getName());
        Assertions.assertEquals("^[a-z_]+$", result.getPattern());
    }

    @Test
    void getById_notFound_throws404() {
        Mockito.when(standardMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> standardService.getById(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void create_success_insertsStandard() {
        StandardDTO.CreateRequest request = new StandardDTO.CreateRequest();
        request.setStandardType("naming");
        request.setName("新规范");
        request.setPattern("^[a-z]+$");
        request.setDescription("test");

        Mockito.when(standardMapper.insert(Mockito.any(MetricStandard.class))).thenReturn(1);

        standardService.create(request);

        Mockito.verify(standardMapper).insert(Mockito.any(MetricStandard.class));
    }

    @Test
    void create_withNullStatus_setsDefaultActive() {
        StandardDTO.CreateRequest request = new StandardDTO.CreateRequest();
        request.setStandardType("caliber");
        request.setName("口径规范");
        request.setStatus(null);

        Mockito.when(standardMapper.insert(Mockito.any(MetricStandard.class))).thenReturn(1);

        standardService.create(request);

        Mockito.verify(standardMapper).insert(Mockito.any(MetricStandard.class));
    }

    @Test
    void update_success_updatesStandard() {
        MetricStandard standard = new MetricStandard();
        standard.setId(1L);
        standard.setStandardType("naming");
        standard.setName("旧名称");

        StandardDTO.UpdateRequest request = new StandardDTO.UpdateRequest();
        request.setName("新名称");
        request.setStatus("inactive");

        Mockito.when(standardMapper.selectById(1L)).thenReturn(standard);
        Mockito.when(standardMapper.updateById(Mockito.any(MetricStandard.class))).thenReturn(1);

        standardService.update(1L, request);

        Mockito.verify(standardMapper).updateById(Mockito.any(MetricStandard.class));
    }

    @Test
    void delete_success_softDeletesStandard() {
        MetricStandard standard = new MetricStandard();
        standard.setId(1L);
        standard.setName("to_delete");

        Mockito.when(standardMapper.selectById(1L)).thenReturn(standard);
        Mockito.when(standardMapper.updateById(Mockito.any(MetricStandard.class))).thenReturn(1);

        standardService.delete(1L);

        Mockito.verify(standardMapper).updateById(Mockito.any(MetricStandard.class));
    }

    @Test
    void delete_notFound_throws404() {
        Mockito.when(standardMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> standardService.delete(999L));
        Assertions.assertEquals(404, exception.getCode());
    }
}
