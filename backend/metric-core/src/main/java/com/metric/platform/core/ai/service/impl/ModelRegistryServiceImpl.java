package com.metric.platform.core.ai.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.ai.dto.ModelDTO;
import com.metric.platform.core.ai.service.ModelRegistryService;
import com.metric.platform.infra.persistence.entity.ModelRegistry;
import com.metric.platform.infra.persistence.mapper.ModelRegistryMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class ModelRegistryServiceImpl implements ModelRegistryService {

    private final ModelRegistryMapper modelRegistryMapper;
    private final ObjectMapper objectMapper;

    @Override
    public PageResult<ModelDTO> listModels(int page, int size) {
        try {
            LambdaQueryWrapper<ModelRegistry> wrapper = new LambdaQueryWrapper<ModelRegistry>()
                    .orderByDesc(ModelRegistry::getCreatedAt);
            Page<ModelRegistry> result = modelRegistryMapper.selectPage(new Page<>(page, size), wrapper);
            List<ModelDTO> dtos = result.getRecords().stream().map(this::convertToDTO).collect(java.util.stream.Collectors.toList());
            return new PageResult<>(dtos, result.getTotal(), page, size);
        } catch (Exception e) {
            log.error("listModels failed", e);
            throw new BusinessException("获取模型列表失败: " + e.getMessage(), e);
        }
    }

    @Override
    public ModelDTO getById(Long id) {
        ModelRegistry entity = modelRegistryMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "模型不存在");
        return convertToDTO(entity);
    }

    @Override
    @Transactional
    public void register(ModelDTO.CreateRequest request) {
        ModelRegistry entity = new ModelRegistry();
        entity.setModelName(request.getModelName());
        entity.setModelType(request.getModelType());
        entity.setVersion(request.getVersion());
        entity.setStatus(request.getStatus() != null ? request.getStatus() : "developing");
        entity.setAccuracy(request.getAccuracy());
        entity.setDescription(request.getDescription());
        entity.setMetricBindings(request.getMetricBindings());
        entity.setCreator(request.getCreator());
        modelRegistryMapper.insert(entity);
    }

    @Override
    @Transactional
    public void update(Long id, ModelDTO.UpdateRequest request) {
        ModelRegistry entity = modelRegistryMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "模型不存在");
        if (request.getModelName() != null) entity.setModelName(request.getModelName());
        if (request.getModelType() != null) entity.setModelType(request.getModelType());
        if (request.getVersion() != null) entity.setVersion(request.getVersion());
        if (request.getStatus() != null) entity.setStatus(request.getStatus());
        if (request.getAccuracy() != null) entity.setAccuracy(request.getAccuracy());
        if (request.getDescription() != null) entity.setDescription(request.getDescription());
        if (request.getMetricBindings() != null) entity.setMetricBindings(request.getMetricBindings());
        modelRegistryMapper.updateById(entity);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        ModelRegistry entity = modelRegistryMapper.selectById(id);
        if (entity == null) throw new BusinessException(404, "模型不存在");
        modelRegistryMapper.deleteById(id);
    }

    @Override
    @Transactional
    public void bindMetric(Long modelId, Long metricId, String bindingType) {
        ModelRegistry entity = modelRegistryMapper.selectById(modelId);
        if (entity == null) throw new BusinessException(404, "模型不存在");
        
        List<Map<String, Object>> bindings = new ArrayList<>();
        if (entity.getMetricBindings() != null && !entity.getMetricBindings().isEmpty()) {
            try {
                bindings = objectMapper.readValue(entity.getMetricBindings(), new TypeReference<List<Map<String, Object>>>() {});
            } catch (Exception e) {
                log.error("解析metricBindings失败", e);
                throw new BusinessException("解析metricBindings失败: " + e.getMessage(), e);
            }
        }
        
        for (Map<String, Object> binding : bindings) {
            if (metricId.equals(binding.get("metricId"))) {
                throw new BusinessException("该指标已绑定");
            }
        }
        
        Map<String, Object> newBinding = new java.util.HashMap<>();
        newBinding.put("metricId", metricId);
        newBinding.put("bindingType", bindingType);
        newBinding.put("boundAt", LocalDateTime.now().toString());
        bindings.add(newBinding);
        
        try {
            entity.setMetricBindings(objectMapper.writeValueAsString(bindings));
        } catch (Exception e) {
            throw new BusinessException("序列化metricBindings失败: " + e.getMessage(), e);
        }
        modelRegistryMapper.updateById(entity);
    }

    @Override
    @Transactional
    public void unbindMetric(Long modelId, Long metricId) {
        ModelRegistry entity = modelRegistryMapper.selectById(modelId);
        if (entity == null) throw new BusinessException(404, "模型不存在");
        
        if (entity.getMetricBindings() == null || entity.getMetricBindings().isEmpty()) {
            return;
        }
        
        List<Map<String, Object>> bindings;
        try {
            bindings = objectMapper.readValue(entity.getMetricBindings(), new TypeReference<List<Map<String, Object>>>() {});
        } catch (Exception e) {
            log.error("解析metricBindings失败", e);
            throw new BusinessException("解析metricBindings失败: " + e.getMessage(), e);
        }
        
        boolean removed = bindings.removeIf(binding -> metricId.equals(binding.get("metricId")));
        if (!removed) {
            throw new BusinessException("未找到该指标绑定");
        }
        
        try {
            entity.setMetricBindings(objectMapper.writeValueAsString(bindings));
        } catch (Exception e) {
            log.error("序列化metricBindings失败", e);
            throw new BusinessException("序列化metricBindings失败: " + e.getMessage(), e);
        }
        modelRegistryMapper.updateById(entity);
    }

    @Override
    public List<Map<String, Object>> getMetricBindings(Long modelId) {
        ModelRegistry entity = modelRegistryMapper.selectById(modelId);
        if (entity == null) throw new BusinessException(404, "模型不存在");
        
        if (entity.getMetricBindings() == null || entity.getMetricBindings().isEmpty()) {
            return new ArrayList<>();
        }
        
        try {
            return objectMapper.readValue(entity.getMetricBindings(), new TypeReference<List<Map<String, Object>>>() {});
        } catch (Exception e) {
            throw new BusinessException("解析metricBindings失败: " + e.getMessage(), e);
        }
    }

    private ModelDTO convertToDTO(ModelRegistry entity) {
        ModelDTO dto = new ModelDTO();
        dto.setId(entity.getId());
        dto.setModelName(entity.getModelName());
        dto.setModelType(entity.getModelType());
        dto.setVersion(entity.getVersion());
        dto.setStatus(entity.getStatus());
        dto.setAccuracy(entity.getAccuracy());
        dto.setDescription(entity.getDescription());
        dto.setCreator(entity.getCreator());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        
        if (entity.getMetricBindings() != null && !entity.getMetricBindings().isEmpty()) {
            try {
                List<ModelDTO.MetricBinding> bindings = objectMapper.readValue(
                        entity.getMetricBindings(),
                        new TypeReference<List<ModelDTO.MetricBinding>>() {}
                );
                dto.setMetricBindings(bindings);
            } catch (Exception e) {
                log.warn("解析metricBindings失败", e);
                dto.setMetricBindings(new ArrayList<>());
            }
        } else {
            dto.setMetricBindings(new ArrayList<>());
        }
        
        return dto;
    }
}
