package com.metric.platform.core.standard.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.standard.dto.StandardDTO;
import com.metric.platform.core.standard.service.StandardService;
import com.metric.platform.infra.persistence.entity.MetricStandard;
import com.metric.platform.infra.persistence.mapper.MetricStandardMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StandardServiceImpl implements StandardService {

    private final MetricStandardMapper standardMapper;

    @Override
    public List<StandardDTO> listByType(String type) {
        LambdaQueryWrapper<MetricStandard> wrapper = new LambdaQueryWrapper<>();
        if (StringUtils.hasText(type)) {
            wrapper.eq(MetricStandard::getStandardType, type);
        }
        wrapper.orderByDesc(MetricStandard::getCreatedAt);
        return standardMapper.selectList(wrapper).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    public StandardDTO getById(Long id) {
        MetricStandard standard = standardMapper.selectById(id);
        if (standard == null) throw new BusinessException(404, "标准规则不存在");
        return convertToDTO(standard);
    }

    @Override
    @Transactional
    public void create(StandardDTO.CreateRequest request) {
        MetricStandard standard = new MetricStandard();
        standard.setStandardType(request.getStandardType());
        standard.setName(request.getName());
        standard.setPattern(request.getPattern());
        standard.setFormula(request.getFormula());
        standard.setCaliberDesc(request.getCaliberDesc());
        standard.setUnit(request.getUnit());
        standard.setExample(request.getExample());
        standard.setDescription(request.getDescription());
        standard.setStatus(request.getStatus() != null ? request.getStatus() : "active");
        standardMapper.insert(standard);
    }

    @Override
    @Transactional
    public void update(Long id, StandardDTO.UpdateRequest request) {
        MetricStandard standard = standardMapper.selectById(id);
        if (standard == null) throw new BusinessException(404, "标准规则不存在");

        if (request.getStandardType() != null) standard.setStandardType(request.getStandardType());
        if (request.getName() != null) standard.setName(request.getName());
        if (request.getPattern() != null) standard.setPattern(request.getPattern());
        if (request.getFormula() != null) standard.setFormula(request.getFormula());
        if (request.getCaliberDesc() != null) standard.setCaliberDesc(request.getCaliberDesc());
        if (request.getUnit() != null) standard.setUnit(request.getUnit());
        if (request.getExample() != null) standard.setExample(request.getExample());
        if (request.getDescription() != null) standard.setDescription(request.getDescription());
        if (request.getStatus() != null) standard.setStatus(request.getStatus());
        standardMapper.updateById(standard);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        MetricStandard standard = standardMapper.selectById(id);
        if (standard == null) throw new BusinessException(404, "标准规则不存在");
        standard.setDeleted(1);
        standardMapper.updateById(standard);
    }

    private StandardDTO convertToDTO(MetricStandard standard) {
        StandardDTO dto = new StandardDTO();
        dto.setId(standard.getId());
        dto.setStandardType(standard.getStandardType());
        dto.setName(standard.getName());
        dto.setPattern(standard.getPattern());
        dto.setFormula(standard.getFormula());
        dto.setCaliberDesc(standard.getCaliberDesc());
        dto.setUnit(standard.getUnit());
        dto.setExample(standard.getExample());
        dto.setDescription(standard.getDescription());
        dto.setStatus(standard.getStatus());
        dto.setCreatedAt(standard.getCreatedAt());
        dto.setUpdatedAt(standard.getUpdatedAt());
        return dto;
    }
}
