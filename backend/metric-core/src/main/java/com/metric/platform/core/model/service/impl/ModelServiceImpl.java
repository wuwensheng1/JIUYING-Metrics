package com.metric.platform.core.model.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.model.dto.ModelDTO;
import com.metric.platform.core.model.service.ModelService;
import com.metric.platform.infra.persistence.entity.AiModel;
import com.metric.platform.infra.persistence.mapper.AiModelMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ModelServiceImpl implements ModelService {

    private final AiModelMapper aiModelMapper;

    @Override
    public PageResult<ModelDTO> listModels(String status, int page, int size) {
        LambdaQueryWrapper<AiModel> wrapper = new LambdaQueryWrapper<>();
        if (status != null && !status.isEmpty()) {
            wrapper.eq(AiModel::getStatus, status);
        }
        wrapper.orderByDesc(AiModel::getCreatedAt);
        Page<AiModel> result = aiModelMapper.selectPage(new Page<>(page, size), wrapper);
        List<ModelDTO> dtos = result.getRecords().stream().map(this::convertToDTO).collect(Collectors.toList());
        return new PageResult<>(dtos, result.getTotal(), page, size);
    }

    @Override
    public ModelDTO getById(Long id) {
        AiModel entity = aiModelMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "模型不存在");
        return convertToDTO(entity);
    }

    @Override
    @Transactional
    public void create(ModelDTO.CreateRequest request) {
        AiModel entity = new AiModel();
        entity.setName(request.getName());
        entity.setModelType(request.getModelType());
        entity.setVersion(request.getVersion());
        entity.setDescription(request.getDescription());
        entity.setRelatedMetrics(request.getRelatedMetrics());
        entity.setStatus("draft");
        aiModelMapper.insert(entity);
    }

    @Override
    public void update(Long id, ModelDTO.UpdateRequest request) {
        AiModel entity = aiModelMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "模型不存在");
        if (request.getName() != null) entity.setName(request.getName());
        if (request.getModelType() != null) entity.setModelType(request.getModelType());
        if (request.getVersion() != null) entity.setVersion(request.getVersion());
        if (request.getStatus() != null) entity.setStatus(request.getStatus());
        if (request.getAccuracy() != null) entity.setAccuracy(request.getAccuracy());
        if (request.getRelatedMetrics() != null) entity.setRelatedMetrics(request.getRelatedMetrics());
        if (request.getDescription() != null) entity.setDescription(request.getDescription());
        aiModelMapper.updateById(entity);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        AiModel entity = aiModelMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "模型不存在");
        entity.setDeleted(1);
        aiModelMapper.updateById(entity);
    }

    private ModelDTO convertToDTO(AiModel entity) {
        ModelDTO dto = new ModelDTO();
        dto.setId(entity.getId());
        dto.setName(entity.getName());
        dto.setModelType(entity.getModelType());
        dto.setVersion(entity.getVersion());
        dto.setStatus(entity.getStatus());
        dto.setAccuracy(entity.getAccuracy());
        dto.setRelatedMetrics(entity.getRelatedMetrics());
        dto.setDescription(entity.getDescription());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
