package com.metric.platform.core.permission.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.core.ai.service.SuperSonicProxyService;
import com.metric.platform.core.system.service.UserMappingService;
import com.metric.platform.infra.persistence.entity.DataPermissionPolicy;
import com.metric.platform.infra.persistence.mapper.DataPermissionPolicyMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;

@ExtendWith(MockitoExtension.class)
class PermissionSyncServiceImplTest {

    @Mock
    private DataPermissionPolicyMapper permissionMapper;

    @Mock
    private SuperSonicProxyService superSonicProxy;

    @Mock
    private UserMappingService userMappingService;

    private PermissionSyncServiceImpl permissionSyncService;

    @BeforeEach
    void setUp() {
        permissionSyncService = new PermissionSyncServiceImpl(
                permissionMapper, superSonicProxy, userMappingService, new ObjectMapper());
    }

    @Test
    void syncPermissionsToSuperSonic_whenNoActivePolicies_returnsZero() {
        Mockito.when(permissionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        int result = permissionSyncService.syncPermissionsToSuperSonic();

        Assertions.assertEquals(0, result);
    }

    @Test
    void syncPermissionToSuperSonic_whenDisabled_returnsZero() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(false);

        DataPermissionPolicy policy = new DataPermissionPolicy();
        policy.setId(1L);
        policy.setPolicyType("row");

        int result = permissionSyncService.syncPermissionToSuperSonic(policy);

        Assertions.assertEquals(0, result);
    }

    @Test
    void syncPermissionToSuperSonic_withColumnType_returnsOne() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(true);

        DataPermissionPolicy policy = new DataPermissionPolicy();
        policy.setId(2L);
        policy.setPolicyType("column");
        policy.setFieldName("salary");
        policy.setMaskRule("PARTIAL");

        int result = permissionSyncService.syncPermissionToSuperSonic(policy);

        Assertions.assertEquals(1, result);
    }

    @Test
    void syncPermissionToSuperSonic_withUnknownType_returnsZero() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(true);

        DataPermissionPolicy policy = new DataPermissionPolicy();
        policy.setId(3L);
        policy.setPolicyType("unknown_type");

        int result = permissionSyncService.syncPermissionToSuperSonic(policy);

        Assertions.assertEquals(0, result);
    }

    @Test
    void getUnsyncedPermissions_returnsActivePolicies() {
        DataPermissionPolicy policy = new DataPermissionPolicy();
        policy.setId(1L);
        policy.setStatus("active");

        Mockito.when(permissionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(policy));

        List<DataPermissionPolicy> result = permissionSyncService.getUnsyncedPermissions();

        Assertions.assertEquals(1, result.size());
    }

    @Test
    void syncAllActivePermissions_delegatesToSyncPermissions() {
        Mockito.when(permissionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        int result = permissionSyncService.syncAllActivePermissions();

        Assertions.assertEquals(0, result);
    }
}
