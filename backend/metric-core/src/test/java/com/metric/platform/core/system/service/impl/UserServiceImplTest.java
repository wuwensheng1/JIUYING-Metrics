package com.metric.platform.core.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.result.PageResult;
import com.metric.platform.core.system.dto.UserDTO;
import com.metric.platform.core.system.service.UserMappingService;
import com.metric.platform.infra.persistence.entity.SysUser;
import com.metric.platform.infra.persistence.entity.SysUserRole;
import com.metric.platform.infra.persistence.mapper.SysUserMapper;
import com.metric.platform.infra.persistence.mapper.SysUserRoleMapper;
import com.metric.platform.infra.persistence.mapper.SysRoleMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Collections;
import java.util.List;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    @Mock
    private SysUserMapper userMapper;

    @Mock
    private SysUserRoleMapper userRoleMapper;

    @Mock
    private SysRoleMapper roleMapper;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private UserMappingService userMappingService;

    private ObjectMapper objectMapper = new ObjectMapper();

    private UserServiceImpl userService;

    @BeforeEach
    void setUp() {
        userService = new UserServiceImpl(userMapper, userRoleMapper, roleMapper, passwordEncoder, userMappingService, objectMapper);
    }

    @Test
    void getUserById_success_returnsUserDTO() {
        SysUser user = new SysUser();
        user.setId(1L);
        user.setUsername("admin");
        user.setName("管理员");
        user.setEmail("admin@test.com");
        user.setStatus(1);

        Mockito.when(userMapper.selectById(1L)).thenReturn(user);
        Mockito.when(userRoleMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        UserDTO result = userService.getUserById(1L);

        Assertions.assertEquals(1L, result.getId());
        Assertions.assertEquals("admin", result.getUsername());
        Assertions.assertEquals("管理员", result.getName());
    }

    @Test
    void getUserById_notFound_throws404() {
        Mockito.when(userMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> userService.getUserById(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void listUsers_returnsPageResult() {
        SysUser user = new SysUser();
        user.setId(1L);
        user.setUsername("admin");
        user.setName("管理员");
        user.setStatus(1);

        Page<SysUser> page = new Page<>(1, 10);
        page.setRecords(List.of(user));
        page.setTotal(1);

        Mockito.when(userMapper.selectPage(Mockito.any(Page.class), Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(page);
        Mockito.when(userRoleMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        PageResult<UserDTO> result = userService.listUsers(1, 10, null);

        Assertions.assertEquals(1, result.getTotal());
        Assertions.assertEquals(1, result.getRecords().size());
        Assertions.assertEquals("admin", result.getRecords().get(0).getUsername());
    }

    @Test
    void createUser_success_insertsUser() {
        UserDTO.CreateRequest request = new UserDTO.CreateRequest();
        request.setUsername("newuser");
        request.setPassword("password123");
        request.setName("新用户");
        request.setRoleIds(List.of(1L));

        Mockito.when(userMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(0L);
        Mockito.when(passwordEncoder.encode("password123")).thenReturn("encoded_password");
        Mockito.when(userMapper.insert(Mockito.any(SysUser.class))).thenReturn(1);
        Mockito.when(userRoleMapper.insert(Mockito.any(SysUserRole.class))).thenReturn(1);

        userService.createUser(request);

        Mockito.verify(userMapper).insert(Mockito.any(SysUser.class));
        Mockito.verify(userRoleMapper).insert(Mockito.any(SysUserRole.class));
    }

    @Test
    void createUser_duplicateUsername_throwsBusinessException() {
        UserDTO.CreateRequest request = new UserDTO.CreateRequest();
        request.setUsername("existing_user");
        request.setName("已存在用户");

        Mockito.when(userMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(1L);

        Assertions.assertThrows(BusinessException.class, () -> userService.createUser(request));
    }

    @Test
    void deleteUser_success_setsStatusToZero() {
        SysUser user = new SysUser();
        user.setId(1L);
        user.setUsername("admin");
        user.setStatus(1);

        Mockito.when(userMapper.selectById(1L)).thenReturn(user);
        Mockito.when(userMapper.updateById(Mockito.any(SysUser.class))).thenReturn(1);

        userService.deleteUser(1L);

        Mockito.verify(userMapper).updateById(Mockito.any(SysUser.class));
    }

    @Test
    void deleteUser_notFound_throws404() {
        Mockito.when(userMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> userService.deleteUser(999L));
        Assertions.assertEquals(404, exception.getCode());
    }

    @Test
    void resetPassword_success_updatesPassword() {
        SysUser user = new SysUser();
        user.setId(1L);
        user.setUsername("admin");

        Mockito.when(userMapper.selectById(1L)).thenReturn(user);
        Mockito.when(passwordEncoder.encode("newpass")).thenReturn("encoded_newpass");
        Mockito.when(userMapper.updateById(Mockito.any(SysUser.class))).thenReturn(1);

        userService.resetPassword(1L, "newpass");

        Mockito.verify(userMapper).updateById(Mockito.any(SysUser.class));
    }
}
