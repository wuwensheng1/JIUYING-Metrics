package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.metric.dto.TagDTO;
import com.metric.platform.core.metric.service.TagService;
import com.metric.platform.infra.persistence.entity.MetricTag;
import com.metric.platform.infra.persistence.entity.MetricTagRelation;
import com.metric.platform.infra.persistence.mapper.MetricTagMapper;
import com.metric.platform.infra.persistence.mapper.MetricTagRelationMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TagServiceImpl implements TagService {

    private final MetricTagMapper tagMapper;
    private final MetricTagRelationMapper tagRelationMapper;

    @Override
    public List<TagDTO> listAll() {
        List<MetricTag> tags = tagMapper.selectList(null);
        return tags.stream().map(this::convertToDTO).collect(Collectors.toList());
    }

    @Override
    public TagDTO getById(Long id) {
        MetricTag tag = tagMapper.selectById(id);
        if (tag == null) throw new BusinessException(404, "标签不存在");
        return convertToDTO(tag);
    }

    @Override
    public void create(TagDTO.CreateRequest request) {
        Long count = tagMapper.selectCount(
                new LambdaQueryWrapper<MetricTag>().eq(MetricTag::getTagCode, request.getTagCode()));
        if (count > 0) throw new BusinessException("标签编码已存在: " + request.getTagCode());

        MetricTag tag = new MetricTag();
        tag.setTagCode(request.getTagCode());
        tag.setTagName(request.getTagName());
        tag.setAliasName(request.getAliasName());
        tag.setDescription(request.getDescription());
        tagMapper.insert(tag);
    }

    @Override
    @Transactional
    public void update(Long id, TagDTO.UpdateRequest request) {
        MetricTag tag = tagMapper.selectById(id);
        if (tag == null) throw new BusinessException(404, "标签不存在");
        if (request.getTagName() != null) tag.setTagName(request.getTagName());
        if (request.getAliasName() != null) tag.setAliasName(request.getAliasName());
        if (request.getDescription() != null) tag.setDescription(request.getDescription());
        tagMapper.updateById(tag);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        tagMapper.deleteById(id);
        tagRelationMapper.delete(new LambdaQueryWrapper<MetricTagRelation>().eq(MetricTagRelation::getTagId, id));
    }

    private TagDTO convertToDTO(MetricTag tag) {
        TagDTO dto = new TagDTO();
        dto.setId(tag.getId());
        dto.setTagCode(tag.getTagCode());
        dto.setTagName(tag.getTagName());
        dto.setAliasName(tag.getAliasName());
        dto.setDescription(tag.getDescription());
        dto.setCreatedAt(tag.getCreatedAt());
        Long metricCount = tagRelationMapper.selectCount(
                new LambdaQueryWrapper<MetricTagRelation>().eq(MetricTagRelation::getTagId, tag.getId()));
        dto.setMetricCount(metricCount.intValue());
        return dto;
    }
}
