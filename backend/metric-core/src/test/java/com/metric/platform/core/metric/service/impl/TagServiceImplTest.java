package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.metric.dto.TagDTO;
import com.metric.platform.infra.persistence.entity.MetricTag;
import com.metric.platform.infra.persistence.entity.MetricTagRelation;
import com.metric.platform.infra.persistence.mapper.MetricTagMapper;
import com.metric.platform.infra.persistence.mapper.MetricTagRelationMapper;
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
class TagServiceImplTest {

    @Mock
    private MetricTagMapper tagMapper;

    @Mock
    private MetricTagRelationMapper tagRelationMapper;

    @InjectMocks
    private TagServiceImpl tagService;

    @Test
    void listAll_returnsTagDTOs() {
        MetricTag tag = new MetricTag();
        tag.setId(1L);
        tag.setTagCode("finance");
        tag.setTagName("财务");
        tag.setAliasName("caiwu");
        tag.setDescription("财务类标签");

        Mockito.when(tagMapper.selectList(null)).thenReturn(List.of(tag));
        Mockito.when(tagRelationMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(3L);

        List<TagDTO> result = tagService.listAll();

        Assertions.assertEquals(1, result.size());
        Assertions.assertEquals("finance", result.get(0).getTagCode());
        Assertions.assertEquals("财务", result.get(0).getTagName());
        Assertions.assertEquals(3, result.get(0).getMetricCount());
    }

    @Test
    void getById_success_returnsTagDTO() {
        MetricTag tag = new MetricTag();
        tag.setId(1L);
        tag.setTagCode("finance");
        tag.setTagName("财务");

        Mockito.when(tagMapper.selectById(1L)).thenReturn(tag);
        Mockito.when(tagRelationMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(0L);

        TagDTO result = tagService.getById(1L);

        Assertions.assertEquals(1L, result.getId());
        Assertions.assertEquals("finance", result.getTagCode());
    }

    @Test
    void getById_notFound_throws404() {
        Mockito.when(tagMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> tagService.getById(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void create_success_insertsTag() {
        TagDTO.CreateRequest request = new TagDTO.CreateRequest();
        request.setTagCode("new_tag");
        request.setTagName("新标签");

        Mockito.when(tagMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(0L);
        Mockito.when(tagMapper.insert(Mockito.any(MetricTag.class))).thenReturn(1);

        tagService.create(request);

        Mockito.verify(tagMapper).insert(Mockito.any(MetricTag.class));
    }

    @Test
    void create_duplicateCode_throwsBusinessException() {
        TagDTO.CreateRequest request = new TagDTO.CreateRequest();
        request.setTagCode("existing_code");
        request.setTagName("已存在标签");

        Mockito.when(tagMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(1L);

        Assertions.assertThrows(BusinessException.class, () -> tagService.create(request));
    }

    @Test
    void update_success_updatesTag() {
        MetricTag tag = new MetricTag();
        tag.setId(1L);
        tag.setTagCode("finance");
        tag.setTagName("财务");

        TagDTO.UpdateRequest request = new TagDTO.UpdateRequest();
        request.setTagName("金融");

        Mockito.when(tagMapper.selectById(1L)).thenReturn(tag);
        Mockito.when(tagMapper.updateById(Mockito.any(MetricTag.class))).thenReturn(1);

        tagService.update(1L, request);

        Mockito.verify(tagMapper).updateById(Mockito.any(MetricTag.class));
    }

    @Test
    void update_notFound_throws404() {
        TagDTO.UpdateRequest request = new TagDTO.UpdateRequest();
        request.setTagName("金融");

        Mockito.when(tagMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> tagService.update(999L, request));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void delete_success_deletesTagAndRelations() {
        Mockito.when(tagMapper.deleteById(1L)).thenReturn(1);
        Mockito.when(tagRelationMapper.delete(Mockito.any(LambdaQueryWrapper.class))).thenReturn(0);

        tagService.delete(1L);

        Mockito.verify(tagMapper).deleteById(1L);
        Mockito.verify(tagRelationMapper).delete(Mockito.any(LambdaQueryWrapper.class));
    }
}
