package com.metric.platform.core.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.system.dto.RoleDTO;
import com.metric.platform.infra.persistence.entity.SysRole;
import com.metric.platform.infra.persistence.entity.SysRolePermission;
import com.metric.platform.infra.persistence.mapper.SysRoleMapper;
import com.metric.platform.infra.persistence.mapper.SysPermissionMapper;
import com.metric.platform.infra.persistence.mapper.SysRolePermissionMapper;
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
class RoleServiceImplTest {

    @Mock
    private SysRoleMapper roleMapper;

    @Mock
    private SysPermissionMapper permissionMapper;

    @Mock
    private SysRolePermissionMapper rolePermissionMapper;

    @InjectMocks
    private RoleServiceImpl roleService;

    @Test
    void getRoleById_success_returnsRoleDTO() {
        SysRole role = new SysRole();
        role.setId(1L);
        role.setRoleCode("admin");
        role.setRoleName("管理员");
        role.setDescription("系统管理员");

        Mockito.when(roleMapper.selectById(1L)).thenReturn(role);
        Mockito.when(rolePermissionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        RoleDTO result = roleService.getRoleById(1L);

        Assertions.assertEquals(1L, result.getId());
        Assertions.assertEquals("admin", result.getRoleCode());
        Assertions.assertEquals("管理员", result.getRoleName());
    }

    @Test
    void getRoleById_notFound_throws404() {
        Mockito.when(roleMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> roleService.getRoleById(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void listAllRoles_returnsRoleDTOs() {
        SysRole role1 = new SysRole();
        role1.setId(1L);
        role1.setRoleCode("admin");
        role1.setRoleName("管理员");

        SysRole role2 = new SysRole();
        role2.setId(2L);
        role2.setRoleCode("viewer");
        role2.setRoleName("查看者");

        Mockito.when(roleMapper.selectList(null)).thenReturn(List.of(role1, role2));
        Mockito.when(rolePermissionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        List<RoleDTO> result = roleService.listAllRoles();

        Assertions.assertEquals(2, result.size());
        Assertions.assertEquals("admin", result.get(0).getRoleCode());
        Assertions.assertEquals("viewer", result.get(1).getRoleCode());
    }

    @Test
    void createRole_success_insertsRole() {
        RoleDTO.CreateRequest request = new RoleDTO.CreateRequest();
        request.setRoleCode("new_role");
        request.setRoleName("新角色");
        request.setPermissionIds(List.of(1L, 2L));

        Mockito.when(roleMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(0L);
        Mockito.when(roleMapper.insert(Mockito.any(SysRole.class))).thenReturn(1);
        Mockito.when(rolePermissionMapper.insert(Mockito.any(SysRolePermission.class))).thenReturn(1);

        roleService.createRole(request);

        Mockito.verify(roleMapper).insert(Mockito.any(SysRole.class));
        Mockito.verify(rolePermissionMapper, Mockito.times(2)).insert(Mockito.any(SysRolePermission.class));
    }

    @Test
    void createRole_duplicateCode_throwsBusinessException() {
        RoleDTO.CreateRequest request = new RoleDTO.CreateRequest();
        request.setRoleCode("existing_code");
        request.setRoleName("已存在角色");

        Mockito.when(roleMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(1L);

        Assertions.assertThrows(BusinessException.class, () -> roleService.createRole(request));
    }

    @Test
    void deleteRole_success_deletesRoleAndPermissions() {
        Mockito.when(rolePermissionMapper.delete(Mockito.any(LambdaQueryWrapper.class))).thenReturn(2);
        Mockito.when(roleMapper.deleteById(1L)).thenReturn(1);

        roleService.deleteRole(1L);

        Mockito.verify(rolePermissionMapper).delete(Mockito.any(LambdaQueryWrapper.class));
        Mockito.verify(roleMapper).deleteById(1L);
    }

    @Test
    void updateRolePermissions_success_updatesPermissions() {
        SysRole role = new SysRole();
        role.setId(1L);
        role.setRoleCode("admin");

        Mockito.when(roleMapper.selectById(1L)).thenReturn(role);
        Mockito.when(rolePermissionMapper.delete(Mockito.any(LambdaQueryWrapper.class))).thenReturn(0);
        Mockito.when(rolePermissionMapper.insert(Mockito.any(SysRolePermission.class))).thenReturn(1);

        roleService.updateRolePermissions(1L, List.of(1L, 2L));

        Mockito.verify(rolePermissionMapper).delete(Mockito.any(LambdaQueryWrapper.class));
        Mockito.verify(rolePermissionMapper, Mockito.times(2)).insert(Mockito.any(SysRolePermission.class));
    }
}
