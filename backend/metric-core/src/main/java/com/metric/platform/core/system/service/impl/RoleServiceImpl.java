package com.metric.platform.core.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.system.dto.RoleDTO;
import com.metric.platform.core.system.service.RoleService;
import com.metric.platform.infra.persistence.entity.SysRole;
import com.metric.platform.infra.persistence.entity.SysRolePermission;
import com.metric.platform.infra.persistence.mapper.SysRoleMapper;
import com.metric.platform.infra.persistence.mapper.SysPermissionMapper;
import com.metric.platform.infra.persistence.mapper.SysRolePermissionMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RoleServiceImpl implements RoleService {

    private final SysRoleMapper roleMapper;
    private final SysPermissionMapper permissionMapper;
    private final SysRolePermissionMapper rolePermissionMapper;

    @Override
    public PageResult<RoleDTO> listRoles(int page, int size, String keyword) {
        LambdaQueryWrapper<SysRole> wrapper = new LambdaQueryWrapper<>();
        if (StringUtils.hasText(keyword)) {
            wrapper.like(SysRole::getRoleName, keyword).or().like(SysRole::getRoleCode, keyword);
        }
        wrapper.orderByDesc(SysRole::getCreatedAt);
        Page<SysRole> pageResult = roleMapper.selectPage(new Page<>(page, size), wrapper);
        List<RoleDTO> roles = pageResult.getRecords().stream().map(this::convertToDTO).collect(Collectors.toList());
        return new PageResult<>(roles, pageResult.getTotal(), page, size);
    }

    @Override
    public List<RoleDTO> listAllRoles() {
        return roleMapper.selectList(null).stream().map(this::convertToDTO).collect(Collectors.toList());
    }

    @Override
    public RoleDTO getRoleById(Long id) {
        SysRole role = roleMapper.selectById(id);
        if (role == null) throw new BusinessException(404, "角色不存在");
        return convertToDTO(role);
    }

    @Override
    @Transactional
    public void createRole(RoleDTO.CreateRequest request) {
        Long count = roleMapper.selectCount(
                new LambdaQueryWrapper<SysRole>().eq(SysRole::getRoleCode, request.getRoleCode()));
        if (count > 0) throw new BusinessException("角色编码已存在");

        SysRole role = new SysRole();
        role.setRoleCode(request.getRoleCode());
        role.setRoleName(request.getRoleName());
        role.setDescription(request.getDescription());
        roleMapper.insert(role);

        if (request.getPermissionIds() != null) {
            for (Long permId : request.getPermissionIds()) {
                SysRolePermission rp = new SysRolePermission();
                rp.setRoleId(role.getId());
                rp.setPermissionId(permId);
                rolePermissionMapper.insert(rp);
            }
        }
    }

    @Override
    @Transactional
    public void updateRole(Long id, RoleDTO.UpdateRequest request) {
        SysRole role = roleMapper.selectById(id);
        if (role == null) throw new BusinessException(404, "角色不存在");
        if (request.getRoleName() != null) role.setRoleName(request.getRoleName());
        if (request.getDescription() != null) role.setDescription(request.getDescription());
        roleMapper.updateById(role);

        if (request.getPermissionIds() != null) {
            rolePermissionMapper.delete(new LambdaQueryWrapper<SysRolePermission>().eq(SysRolePermission::getRoleId, id));
            for (Long permId : request.getPermissionIds()) {
                SysRolePermission rp = new SysRolePermission();
                rp.setRoleId(id);
                rp.setPermissionId(permId);
                rolePermissionMapper.insert(rp);
            }
        }
    }

    @Override
    @Transactional
    public void deleteRole(Long id) {
        rolePermissionMapper.delete(new LambdaQueryWrapper<SysRolePermission>().eq(SysRolePermission::getRoleId, id));
        roleMapper.deleteById(id);
    }

    @Override
    @Transactional
    public void updateRolePermissions(Long id, List<Long> permissionIds) {
        SysRole role = roleMapper.selectById(id);
        if (role == null) throw new BusinessException(404, "角色不存在");

        rolePermissionMapper.delete(new LambdaQueryWrapper<SysRolePermission>().eq(SysRolePermission::getRoleId, id));
        if (permissionIds != null) {
            for (Long permId : permissionIds) {
                SysRolePermission rp = new SysRolePermission();
                rp.setRoleId(id);
                rp.setPermissionId(permId);
                rolePermissionMapper.insert(rp);
            }
        }
    }

    private RoleDTO convertToDTO(SysRole role) {
        RoleDTO dto = new RoleDTO();
        dto.setId(role.getId());
        dto.setRoleCode(role.getRoleCode());
        dto.setRoleName(role.getRoleName());
        dto.setDescription(role.getDescription());
        dto.setCreatedAt(role.getCreatedAt());
        List<SysRolePermission> rps = rolePermissionMapper.selectList(
                new LambdaQueryWrapper<SysRolePermission>().eq(SysRolePermission::getRoleId, role.getId()));
        if (!rps.isEmpty()) {
            List<Long> permIds = rps.stream().map(SysRolePermission::getPermissionId).collect(Collectors.toList());
            dto.setPermissions(permissionMapper.selectBatchIds(permIds).stream()
                    .map(p -> p.getPermissionCode()).collect(Collectors.toList()));
        }
        return dto;
    }
}
