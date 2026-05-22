package com.metric.platform.core.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.infra.persistence.entity.SysPermission;
import com.metric.platform.infra.persistence.mapper.SysPermissionMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class PermissionServiceImplTest {

    @Mock
    private SysPermissionMapper permissionMapper;

    @InjectMocks
    private PermissionServiceImpl permissionService;

    @Test
    void listByModule_returnsPermissions() {
        SysPermission perm1 = new SysPermission();
        perm1.setId(1L);
        perm1.setPermissionCode("metric:create");
        perm1.setModule("metric");

        SysPermission perm2 = new SysPermission();
        perm2.setId(2L);
        perm2.setPermissionCode("metric:delete");
        perm2.setModule("metric");

        Mockito.when(permissionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(perm1, perm2));

        List<SysPermission> result = permissionService.listByModule("metric");

        Assertions.assertEquals(2, result.size());
        Assertions.assertEquals("metric:create", result.get(0).getPermissionCode());
        Assertions.assertEquals("metric:delete", result.get(1).getPermissionCode());
    }

    @Test
    void listByModule_nullModule_returnsAllPermissions() {
        SysPermission perm = new SysPermission();
        perm.setId(1L);
        perm.setPermissionCode("system:admin");

        Mockito.when(permissionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(perm));

        List<SysPermission> result = permissionService.listByModule(null);

        Assertions.assertEquals(1, result.size());
    }

    @Test
    void create_success_insertsPermission() {
        SysPermission permission = new SysPermission();
        permission.setPermissionCode("metric:update");
        permission.setModule("metric");

        Mockito.when(permissionMapper.insert(Mockito.any(SysPermission.class))).thenReturn(1);

        permissionService.create(permission);

        Mockito.verify(permissionMapper).insert(Mockito.any(SysPermission.class));
    }

    @Test
    void delete_success_deletesPermission() {
        Mockito.when(permissionMapper.deleteById(1L)).thenReturn(1);

        permissionService.delete(1L);

        Mockito.verify(permissionMapper).deleteById(1L);
    }
}
