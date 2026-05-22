package com.metric.platform.core.permission.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.permission.dto.DataPermissionDTO;
import com.metric.platform.core.permission.service.DataPermissionService;
import com.metric.platform.infra.persistence.entity.DataPermissionPolicy;
import com.metric.platform.infra.persistence.mapper.DataPermissionPolicyMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DataPermissionServiceImpl implements DataPermissionService {

    private final DataPermissionPolicyMapper permissionMapper;

    @Override
    public List<DataPermissionDTO> listByType(String type) {
        LambdaQueryWrapper<DataPermissionPolicy> wrapper = new LambdaQueryWrapper<>();
        if (StringUtils.hasText(type)) {
            wrapper.eq(DataPermissionPolicy::getPolicyType, type);
        }
        wrapper.orderByDesc(DataPermissionPolicy::getCreatedAt);
        return permissionMapper.selectList(wrapper).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    public DataPermissionDTO getById(Long id) {
        DataPermissionPolicy policy = permissionMapper.selectById(id);
        if (policy == null) throw new BusinessException(404, "数据权限策略不存在");
        return convertToDTO(policy);
    }

    @Override
    @Transactional
    public void create(DataPermissionDTO.CreateRequest request) {
        DataPermissionPolicy policy = new DataPermissionPolicy();
        policy.setPolicyType(request.getPolicyType());
        policy.setName(request.getName());
        policy.setRoleId(request.getRoleId());
        policy.setRoleName(request.getRoleName());
        policy.setMetricId(request.getMetricId());
        policy.setMetricName(request.getMetricName());
        policy.setFilterField(request.getFilterField());
        policy.setFilterOperator(request.getFilterOperator());
        policy.setFilterValue(request.getFilterValue());
        policy.setFieldName(request.getFieldName());
        policy.setMaskRule(request.getMaskRule());
        policy.setReplaceValue(request.getReplaceValue());
        policy.setStatus(request.getStatus() != null ? request.getStatus() : "active");
        permissionMapper.insert(policy);
    }

    @Override
    @Transactional
    public void update(Long id, DataPermissionDTO.UpdateRequest request) {
        DataPermissionPolicy policy = permissionMapper.selectById(id);
        if (policy == null) throw new BusinessException(404, "数据权限策略不存在");

        if (request.getPolicyType() != null) policy.setPolicyType(request.getPolicyType());
        if (request.getName() != null) policy.setName(request.getName());
        if (request.getRoleId() != null) policy.setRoleId(request.getRoleId());
        if (request.getRoleName() != null) policy.setRoleName(request.getRoleName());
        if (request.getMetricId() != null) policy.setMetricId(request.getMetricId());
        if (request.getMetricName() != null) policy.setMetricName(request.getMetricName());
        if (request.getFilterField() != null) policy.setFilterField(request.getFilterField());
        if (request.getFilterOperator() != null) policy.setFilterOperator(request.getFilterOperator());
        if (request.getFilterValue() != null) policy.setFilterValue(request.getFilterValue());
        if (request.getFieldName() != null) policy.setFieldName(request.getFieldName());
        if (request.getMaskRule() != null) policy.setMaskRule(request.getMaskRule());
        if (request.getReplaceValue() != null) policy.setReplaceValue(request.getReplaceValue());
        if (request.getStatus() != null) policy.setStatus(request.getStatus());
        permissionMapper.updateById(policy);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        DataPermissionPolicy policy = permissionMapper.selectById(id);
        if (policy == null) throw new BusinessException(404, "数据权限策略不存在");
        permissionMapper.deleteById(id);
    }

    private DataPermissionDTO convertToDTO(DataPermissionPolicy policy) {
        DataPermissionDTO dto = new DataPermissionDTO();
        dto.setId(policy.getId());
        dto.setPolicyType(policy.getPolicyType());
        dto.setName(policy.getName());
        dto.setRoleId(policy.getRoleId());
        dto.setRoleName(policy.getRoleName());
        dto.setMetricId(policy.getMetricId());
        dto.setMetricName(policy.getMetricName());
        dto.setFilterField(policy.getFilterField());
        dto.setFilterOperator(policy.getFilterOperator());
        dto.setFilterValue(policy.getFilterValue());
        dto.setFieldName(policy.getFieldName());
        dto.setMaskRule(policy.getMaskRule());
        dto.setReplaceValue(policy.getReplaceValue());
        dto.setStatus(policy.getStatus());
        dto.setCreatedAt(policy.getCreatedAt());
        dto.setUpdatedAt(policy.getUpdatedAt());
        return dto;
    }
}
