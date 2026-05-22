package com.metric.platform.core.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.metric.platform.common.exception.BusinessException;
import com.metric.platform.common.util.JwtUtil;
import com.metric.platform.core.system.dto.LoginRequest;
import com.metric.platform.core.system.dto.LoginResponse;
import com.metric.platform.core.system.dto.RegisterRequest;
import com.metric.platform.core.system.service.UserMappingService;
import com.metric.platform.infra.persistence.entity.*;
import com.metric.platform.infra.persistence.mapper.*;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;
import com.metric.platform.common.service.RedisService;
import io.micrometer.core.instrument.Counter;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.util.Collections;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private SysUserMapper userMapper;

    @Mock
    private SysRoleMapper roleMapper;

    @Mock
    private SysUserRoleMapper userRoleMapper;

    @Mock
    private SysPermissionMapper permissionMapper;

    @Mock
    private SysRolePermissionMapper rolePermissionMapper;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private UserMappingService userMappingService;

    @Mock
    private RedisService redisService;

    @Mock
    private Counter loginCounter;

    private AuthServiceImpl authService;

    private JwtUtil jwtUtil;

    @BeforeEach
    void setUp() throws Exception {
        jwtUtil = createRealJwtUtil();
        authService = new AuthServiceImpl(userMapper, roleMapper, userRoleMapper,
                permissionMapper, rolePermissionMapper, jwtUtil, passwordEncoder, userMappingService, redisService, loginCounter);
    }

    private JwtUtil createRealJwtUtil() throws Exception {
        Constructor<JwtUtil> constructor = JwtUtil.class.getDeclaredConstructor();
        constructor.setAccessible(true);
        JwtUtil util = constructor.newInstance();

        Field secretField = JwtUtil.class.getDeclaredField("secret");
        secretField.setAccessible(true);
        secretField.set(util, "test-secret-key-for-unit-testing-must-be-long-enough");

        Field accessTokenExpirationField = JwtUtil.class.getDeclaredField("accessTokenExpiration");
        accessTokenExpirationField.setAccessible(true);
        accessTokenExpirationField.set(util, 7200L);

        Field refreshTokenExpirationField = JwtUtil.class.getDeclaredField("refreshTokenExpiration");
        refreshTokenExpirationField.setAccessible(true);
        refreshTokenExpirationField.set(util, 604800L);

        return util;
    }

    @Test
    void login_wrongPassword_throws401() {
        LoginRequest request = new LoginRequest();
        request.setUsername("admin");
        request.setPassword("wrong_password");

        SysUser user = new SysUser();
        user.setId(1L);
        user.setUsername("admin");
        user.setPassword("encoded_password");
        user.setStatus(1);

        Mockito.when(userMapper.selectOne(Mockito.any(LambdaQueryWrapper.class))).thenReturn(user);
        Mockito.when(passwordEncoder.matches("wrong_password", "encoded_password")).thenReturn(false);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> authService.login(request));
        Assertions.assertEquals(401, exception.getCode());
    }

    @Test
    void login_disabledUser_throws403() {
        LoginRequest request = new LoginRequest();
        request.setUsername("disabled_user");
        request.setPassword("password123");

        SysUser user = new SysUser();
        user.setId(2L);
        user.setUsername("disabled_user");
        user.setPassword("encoded_password");
        user.setStatus(0);

        Mockito.when(userMapper.selectOne(Mockito.any(LambdaQueryWrapper.class))).thenReturn(user);
        Mockito.when(passwordEncoder.matches("password123", "encoded_password")).thenReturn(true);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> authService.login(request));
        Assertions.assertEquals(403, exception.getCode());
    }

    @Test
    void login_success_returnsLoginResponse() {
        LoginRequest request = new LoginRequest();
        request.setUsername("admin");
        request.setPassword("password123");

        SysUser user = new SysUser();
        user.setId(1L);
        user.setUsername("admin");
        user.setPassword("encoded_password");
        user.setStatus(1);
        user.setName("Admin");
        user.setEmail("admin@test.com");

        Mockito.when(userMapper.selectOne(Mockito.any(LambdaQueryWrapper.class))).thenReturn(user);
        Mockito.when(userMapper.selectById(1L)).thenReturn(user);
        Mockito.when(passwordEncoder.matches("password123", "encoded_password")).thenReturn(true);
        Mockito.when(userRoleMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        UserMapping mapping = new UserMapping();
        mapping.setId(1L);
        Mockito.lenient().when(userMappingService.syncUserToSuperSonic(1L)).thenReturn(mapping);
        Mockito.lenient().when(userMappingService.getSuperSonicTokenForUser(1L)).thenReturn("ss_token");
        Mockito.lenient().when(userMappingService.getSuperSonicUserId(1L)).thenReturn(100L);

        LoginResponse response = authService.login(request);

        Assertions.assertNotNull(response.getAccessToken());
        Assertions.assertNotNull(response.getRefreshToken());
        Assertions.assertEquals(7200L, response.getExpiresIn());
    }

    @Test
    void register_success_createsUser() {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("newuser");
        request.setPassword("password123");
        request.setName("New User");
        request.setEmail("new@example.com");

        Mockito.when(userMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(0L);
        Mockito.when(passwordEncoder.encode("password123")).thenReturn("encoded_password");
        Mockito.when(userMapper.insert(Mockito.any(SysUser.class))).thenReturn(1);
        Mockito.when(userRoleMapper.insert(Mockito.any(SysUserRole.class))).thenReturn(1);

        authService.register(request);

        Mockito.verify(userMapper).insert(Mockito.any(SysUser.class));
        Mockito.verify(userRoleMapper).insert(Mockito.any(SysUserRole.class));
    }

    @Test
    void register_duplicateUsername_throwsBusinessException() {
        RegisterRequest request = new RegisterRequest();
        request.setUsername("existing_user");
        request.setPassword("password123");
        request.setName("Existing User");

        Mockito.when(userMapper.selectCount(Mockito.any(LambdaQueryWrapper.class))).thenReturn(1L);

        Assertions.assertThrows(BusinessException.class, () -> authService.register(request));
    }

    @Test
    void refreshToken_success_returnsNewTokens() {
        String accessToken = jwtUtil.generateAccessToken(1L, "admin", "");
        String refreshToken = jwtUtil.generateRefreshToken(1L, "admin");

        SysUser user = new SysUser();
        user.setId(1L);
        user.setUsername("admin");
        user.setName("Admin");
        user.setEmail("admin@test.com");

        Mockito.when(userMapper.selectById(1L)).thenReturn(user);
        Mockito.when(userRoleMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        LoginResponse response = authService.refreshToken(refreshToken);

        Assertions.assertNotNull(response.getAccessToken());
        Assertions.assertNotNull(response.getRefreshToken());
    }

    @Test
    void refreshToken_invalidToken_throwsBusinessException() {
        String invalidToken = "invalid.token.here";

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> authService.refreshToken(invalidToken));
        Assertions.assertEquals(401, exception.getCode());
    }

    @Test
    void getCurrentUser_success_returnsUserInfo() {
        SysUser user = new SysUser();
        user.setId(1L);
        user.setUsername("admin");
        user.setName("Admin User");
        user.setEmail("admin@example.com");
        user.setDepartment("IT");
        user.setAvatar("avatar.png");

        Mockito.when(userMapper.selectById(1L)).thenReturn(user);
        Mockito.when(userRoleMapper.selectList(Mockito.any(LambdaQueryWrapper.class)))
                .thenReturn(Collections.emptyList());

        LoginResponse.UserInfo userInfo = authService.getCurrentUser(1L);

        Assertions.assertEquals(1L, userInfo.getId());
        Assertions.assertEquals("admin", userInfo.getUsername());
        Assertions.assertEquals("Admin User", userInfo.getName());
    }

    @Test
    void getCurrentUser_notFound_throws404() {
        Mockito.when(userMapper.selectById(999L)).thenReturn(null);

        BusinessException exception = Assertions.assertThrows(BusinessException.class,
                () -> authService.getCurrentUser(999L));
        Assertions.assertEquals(404, exception.getCode());
    }
}
