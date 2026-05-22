package com.metric.platform.core.permission.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.core.permission.dto.DataPermissionDTO;
import com.metric.platform.infra.persistence.entity.DataPermissionPolicy;
import com.metric.platform.infra.persistence.mapper.DataPermissionPolicyMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class DataPermissionServiceImplTest {

    @Mock
    private DataPermissionPolicyMapper permissionMapper;

    @InjectMocks
    private DataPermissionServiceImpl dataPermissionService;

    @Test
    void listByType_withType_returnsFilteredList() {
        DataPermissionPolicy policy = new DataPermissionPolicy();
        policy.setId(1L);
        policy.setPolicyType("row");
        policy.setName("行级权限");

        Mockito.when(permissionMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(List.of(policy));

        List<DataPermissionDTO> result = dataPermissionService.listByType("row");

        Assertions.assertEquals(1, result.size());
        Assertions.assertEquals("row", result.get(0).getPolicyType());
    }

    @Test
    void getById_whenFound_returnsDTO() {
        DataPermissionPolicy policy = new DataPermissionPolicy();
        policy.setId(1L);
        policy.setPolicyType("column");
        policy.setName("列级权限");

        Mockito.when(permissionMapper.selectById(1L)).thenReturn(policy);

        DataPermissionDTO result = dataPermissionService.getById(1L);

        Assertions.assertEquals(1L, result.getId());
        Assertions.assertEquals("column", result.getPolicyType());
    }

    @Test
    void getById_whenNotFound_throws404() {
        Mockito.when(permissionMapper.selectById(999L)).thenReturn(null);

        BusinessException ex = Assertions.assertThrows(BusinessException.class,
                () -> dataPermissionService.getById(999L));
        Assertions.assertEquals(404, ex.getCode());
    }

    @Test
    void create_withValidRequest_insertsPolicy() {
        DataPermissionDTO.CreateRequest request = new DataPermissionDTO.CreateRequest();
        request.setPolicyType("row");
        request.setName("测试权限");
        request.setRoleId(1L);
        request.setFilterField("business_domain");
        request.setFilterOperator("=");
        request.setFilterValue("生产");

        Mockito.when(permissionMapper.insert(Mockito.any(DataPermissionPolicy.class))).thenReturn(1);

        dataPermissionService.create(request);

        Mockito.verify(permissionMapper).insert(Mockito.any(DataPermissionPolicy.class));
    }

    @Test
    void delete_whenFound_deletesPolicy() {
        DataPermissionPolicy policy = new DataPermissionPolicy();
        policy.setId(1L);

        Mockito.when(permissionMapper.selectById(1L)).thenReturn(policy);
        Mockito.when(permissionMapper.deleteById(1L)).thenReturn(1);

        dataPermissionService.delete(1L);

        Mockito.verify(permissionMapper).deleteById(1L);
    }

    @Test
    void delete_whenNotFound_throws404() {
        Mockito.when(permissionMapper.selectById(999L)).thenReturn(null);

        Assertions.assertThrows(BusinessException.class, () -> dataPermissionService.delete(999L));
    }
}
