package com.metric.platform.core.metric.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.metric.dto.DimensionDTO;
import com.metric.platform.core.metric.service.DimensionService;
import com.metric.platform.infra.persistence.entity.MetricDimension;
import com.metric.platform.infra.persistence.mapper.MetricDimensionMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DimensionServiceImpl implements DimensionService {

    private final MetricDimensionMapper dimensionMapper;

    @Override
    public List<DimensionDTO> listTree() {
        List<MetricDimension> all = dimensionMapper.selectList(
                new LambdaQueryWrapper<MetricDimension>().orderByAsc(MetricDimension::getSortOrder));
        List<DimensionDTO> dtos = all.stream().map(this::convertToDTO).collect(Collectors.toList());
        Map<Long, DimensionDTO> idMap = dtos.stream().collect(Collectors.toMap(DimensionDTO::getId, d -> d));
        List<DimensionDTO> roots = new ArrayList<>();
        for (DimensionDTO dto : dtos) {
            if (dto.getParentId() == null || dto.getParentId() == 0) {
                roots.add(dto);
            } else {
                DimensionDTO parent = idMap.get(dto.getParentId());
                if (parent != null) {
                    if (parent.getChildren() == null) parent.setChildren(new ArrayList<>());
                    parent.getChildren().add(dto);
                }
            }
        }
        return roots;
    }

    @Override
    public List<DimensionDTO> listAll() {
        List<MetricDimension> all = dimensionMapper.selectList(
                new LambdaQueryWrapper<MetricDimension>().orderByAsc(MetricDimension::getSortOrder));
        return all.stream().map(this::convertToDTO).collect(Collectors.toList());
    }

    @Override
    public DimensionDTO getById(Long id) {
        MetricDimension dim = dimensionMapper.selectById(id);
        if (dim == null) throw new BusinessException(404, "维度不存在");
        return convertToDTO(dim);
    }

    @Override
    @Transactional
    public void create(DimensionDTO.CreateRequest request) {
        Long count = dimensionMapper.selectCount(
                new LambdaQueryWrapper<MetricDimension>().eq(MetricDimension::getDimensionCode, request.getDimensionCode()));
        if (count > 0) throw new BusinessException("维度编码已存在: " + request.getDimensionCode());

        MetricDimension dim = new MetricDimension();
        dim.setDimensionCode(request.getDimensionCode());
        dim.setDimensionName(request.getDimensionName());
        dim.setDescription(request.getDescription());
        dim.setParentId(request.getParentId() != null ? request.getParentId() : 0L);
        dim.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);
        dimensionMapper.insert(dim);
    }

    @Override
    public void update(Long id, DimensionDTO.UpdateRequest request) {
        MetricDimension dim = dimensionMapper.selectById(id);
        if (dim == null) throw new BusinessException(404, "维度不存在");
        if (request.getDimensionName() != null) dim.setDimensionName(request.getDimensionName());
        if (request.getDescription() != null) dim.setDescription(request.getDescription());
        if (request.getParentId() != null) dim.setParentId(request.getParentId());
        if (request.getSortOrder() != null) dim.setSortOrder(request.getSortOrder());
        dimensionMapper.updateById(dim);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        dimensionMapper.deleteById(id);
    }

    private DimensionDTO convertToDTO(MetricDimension dim) {
        DimensionDTO dto = new DimensionDTO();
        dto.setId(dim.getId());
        dto.setDimensionCode(dim.getDimensionCode());
        dto.setDimensionName(dim.getDimensionName());
        dto.setDescription(dim.getDescription());
        dto.setParentId(dim.getParentId());
        dto.setSortOrder(dim.getSortOrder());
        dto.setCreatedAt(dim.getCreatedAt());
        return dto;
    }
}
