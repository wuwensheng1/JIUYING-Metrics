package com.metric.platform.core.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.core.ai.service.SuperSonicProxyService;
import com.metric.platform.core.config.service.ConfigService;
import com.metric.platform.infra.persistence.entity.SysUser;
import com.metric.platform.infra.persistence.entity.UserMapping;
import com.metric.platform.infra.persistence.mapper.SysUserMapper;
import com.metric.platform.infra.persistence.mapper.UserMappingMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class UserMappingServiceImplTest {

    @Mock
    private UserMappingMapper userMappingMapper;

    @Mock
    private SysUserMapper sysUserMapper;

    @Mock
    private SuperSonicProxyService superSonicProxy;

    @Mock
    private ConfigService configService;

    @InjectMocks
    private UserMappingServiceImpl userMappingService;

    @Test
    void getByLocalUserId_whenFound_returnsMapping() {
        UserMapping mapping = new UserMapping();
        mapping.setId(1L);
        mapping.setLocalUserId(100L);
        mapping.setSupersonicUserId(200L);
        mapping.setSyncStatus("synced");

        Mockito.when(userMappingMapper.selectOne(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(mapping);

        UserMapping result = userMappingService.getByLocalUserId(100L);

        Assertions.assertNotNull(result);
        Assertions.assertEquals(200L, result.getSupersonicUserId());
    }

    @Test
    void syncUserToSuperSonic_whenDisabled_returnsNull() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(false);

        UserMapping result = userMappingService.syncUserToSuperSonic(1L);

        Assertions.assertNull(result);
    }

    @Test
    void syncUserToSuperSonic_whenUserNotFound_returnsNull() {
        Mockito.when(superSonicProxy.isEnabled()).thenReturn(true);
        Mockito.when(sysUserMapper.selectById(999L)).thenReturn(null);

        UserMapping result = userMappingService.syncUserToSuperSonic(999L);

        Assertions.assertNull(result);
    }

    @Test
    void listAll_returnsAllMappings() {
        UserMapping mapping = new UserMapping();
        mapping.setId(1L);
        mapping.setLocalUserId(100L);

        Mockito.when(userMappingMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(mapping));

        List<UserMapping> result = userMappingService.listAll();

        Assertions.assertEquals(1, result.size());
    }

    @Test
    void getSuperSonicUserId_whenMappingExists_returnsId() {
        UserMapping mapping = new UserMapping();
        mapping.setSupersonicUserId(200L);

        Mockito.when(userMappingMapper.selectOne(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(mapping);

        Long result = userMappingService.getSuperSonicUserId(100L);

        Assertions.assertEquals(200L, result);
    }
}
